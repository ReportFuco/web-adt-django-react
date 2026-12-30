"""Operaciones de redacción. Las usan el servidor MCP y la página de subida."""
import secrets

from django.conf import settings
from django.core import signing
from django.core.cache import cache
from django.core.files.base import ContentFile
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.utils.html import strip_tags
from django.utils.text import slugify

from noticias.models import FotoNoticia, Noticia, Tag

from .contenido import FIGURA, a_marcas, armar, figura, url_foto
from .errores import ErrorRedaccion
from .imagenes import descargar_imagen, validar_imagen
from .models import ClaveCreacion, EnlaceFotos, RegistroIA

MAX_FOTOS = 20
SAL_VISTA = 'redaccion.vista-previa'
VISTA_SEGUNDOS = 24 * 3600


def _registrar(usuario, accion, noticia, **detalle):
    RegistroIA.objects.create(
        usuario=usuario, accion=accion, noticia=noticia, titulo=noticia.titulo, detalle=detalle,
    )


def _limpiar_cache():
    transaction.on_commit(cache.clear)


def _obtener(noticia_id, bloquear=False):
    qs = Noticia.objects.select_for_update() if bloquear else Noticia.objects
    noticia = qs.filter(pk=noticia_id).first()
    if noticia is None:
        raise ErrorRedaccion(f'No existe la noticia {noticia_id}.')
    return noticia


def _revisar_version(noticia, version):
    if parse_datetime(version or '') != noticia.actualizada_en:
        raise ErrorRedaccion(
            'La noticia cambió desde que la leíste. Vuelve a usar ver_noticia y aplica tus cambios sobre esa versión.'
        )


def _titulo(titulo):
    titulo = ' '.join(strip_tags(titulo or '').split())
    if not titulo or len(titulo) > 255:
        raise ErrorRedaccion('El título debe tener entre 1 y 255 caracteres.')
    return titulo


def _texto(valor, nombre):
    valor = ' '.join((valor or '').split())
    if len(valor) > 255:
        raise ErrorRedaccion(f'{nombre} no puede superar 255 caracteres.')
    return valor or None


def _slug(titulo, noticia_id=None):
    base = slugify(titulo)[:180].strip('-') or 'noticia'
    slug, n = base, 2
    while Noticia.objects.filter(slug=slug).exclude(pk=noticia_id).exists():
        slug, n = f'{base}-{n}', n + 1
    return slug


def _tags(nombres, crear_nuevos):
    encontrados, faltan = [], []
    for nombre in dict.fromkeys(' '.join(n.split()) for n in nombres if n.strip()):
        tag = Tag.objects.filter(nombre__iexact=nombre).first()
        if tag:
            encontrados.append(tag)
        elif crear_nuevos and len(nombre) <= 50:
            encontrados.append(Tag.objects.create(nombre=nombre))
        else:
            faltan.append(nombre)
    if faltan:
        raise ErrorRedaccion(
            f'Estos tags no existen: {", ".join(faltan)}. Usa los de listar_tags o, si el '
            'administrador está de acuerdo, repite con crear_tags_nuevos=true (máximo 50 caracteres).'
        )
    return encontrados


def enlace_publico(noticia):
    return f'{settings.FRONTEND_URL.rstrip("/")}/noticias/{noticia.pk}/{noticia.slug}'


def enlace_vista_previa(noticia):
    token = signing.dumps(noticia.pk, salt=SAL_VISTA)
    return f'{settings.API_PUBLIC_URL}/vista-previa/{token}/'


def noticia_de_vista(token):
    try:
        pk = signing.loads(token, salt=SAL_VISTA, max_age=VISTA_SEGUNDOS)
    except signing.BadSignature:
        return None
    return Noticia.objects.filter(pk=pk).first()


def datos_foto(foto):
    return {
        'id': foto.pk, 'marca': f'[foto:{foto.pk}]', 'url': url_foto(foto.imagen),
        'texto_alternativo': foto.titulo or '', 'pie': foto.descripcion or '', 'credito': foto.credito or '',
        'en_texto': foto.en_contenido, 'en_galeria_final': foto.mostrar_en_galeria,
    }


def resumen(noticia):
    return {
        'id': noticia.pk, 'titulo': noticia.titulo, 'estado': noticia.estado,
        'autor': noticia.autor.username, 'fecha': noticia.fecha_publicacion.isoformat(),
        'version': noticia.actualizada_en.isoformat(),
        'enlace': enlace_publico(noticia) if noticia.estado == Noticia.PUBLICADA else None,
    }


def ficha(noticia):
    noticia.refresh_from_db()
    return {
        **resumen(noticia),
        'contenido': a_marcas(noticia.contenido),
        'tags': list(noticia.tags.order_by('nombre').values_list('nombre', flat=True)),
        'fuente': noticia.fuente or '', 'destacado': noticia.destacado,
        'portada': url_foto(noticia.imagen),
        'fotos': [datos_foto(f) for f in noticia.fotos.all()],
        'vista_previa': enlace_vista_previa(noticia),
    }


def buscar(texto='', estado=None, limite=10):
    qs = Noticia.objects.select_related('autor').order_by('-fecha_publicacion')
    if texto:
        qs = qs.filter(Q(titulo__icontains=texto) | Q(contenido__icontains=texto) | Q(tags__nombre__icontains=texto))
    if estado:
        qs = qs.filter(estado=estado)
    return [resumen(n) for n in qs.distinct()[:max(1, min(limite, 30))]]


def ver(noticia_id):
    return ficha(_obtener(noticia_id))


def crear_borrador(usuario, clave, titulo, contenido, tags=(), fuente='', crear_tags_nuevos=False):
    clave = (clave or '').strip()
    if not 8 <= len(clave) <= 100:
        raise ErrorRedaccion('clave_unica debe tener entre 8 y 100 caracteres.')

    def anterior():
        previa = ClaveCreacion.objects.select_related('noticia').filter(usuario=usuario, clave=clave).first()
        return ficha(previa.noticia) if previa else None

    if existente := anterior():
        return existente
    titulo, fuente = _titulo(titulo), _texto(fuente, 'La fuente')
    html, _ = armar(contenido, {})
    try:
        with transaction.atomic():
            noticia = Noticia.objects.create(
                titulo=titulo, contenido=html, autor=usuario, fuente=fuente,
                slug=_slug(titulo), estado=Noticia.BORRADOR,
            )
            ClaveCreacion.objects.create(usuario=usuario, clave=clave, noticia=noticia)
            noticia.tags.set(_tags(tags, crear_tags_nuevos))
            _registrar(usuario, 'crear_borrador', noticia)
    except IntegrityError:
        if existente := anterior():
            return existente
        raise ErrorRedaccion('Otra noticia se creó al mismo tiempo. Intenta de nuevo.')
    return ficha(noticia)


@transaction.atomic
def editar(usuario, noticia_id, version, titulo=None, contenido=None, tags=None, fuente=None,
           destacado=None, portada_foto_id=None, fotos_galeria=None, crear_tags_nuevos=False):
    noticia = _obtener(noticia_id, bloquear=True)
    _revisar_version(noticia, version)
    antes = {}
    fotos = {f.pk: f for f in noticia.fotos.all()}

    def cambiar(campo, valor):
        antes[campo] = getattr(noticia, campo)
        setattr(noticia, campo, valor)

    if titulo is not None:
        cambiar('titulo', _titulo(titulo))
        if noticia.estado == Noticia.BORRADOR:
            cambiar('slug', _slug(noticia.titulo, noticia.pk))
    if fuente is not None:
        cambiar('fuente', _texto(fuente, 'La fuente'))
    if destacado is not None:
        cambiar('destacado', destacado)
    if contenido is not None:
        html, usadas = armar(contenido, fotos)
        cambiar('contenido', html)
        noticia.fotos.filter(pk__in=usadas).update(en_contenido=True, mostrar_en_galeria=False)
        noticia.fotos.exclude(pk__in=usadas).update(en_contenido=False)
    if portada_foto_id is not None:
        if portada_foto_id not in fotos:
            raise ErrorRedaccion(f'La foto {portada_foto_id} no existe en esta noticia.')
        antes['imagen'] = noticia.imagen.name if noticia.imagen else None
        noticia.imagen = fotos[portada_foto_id].imagen.name
    if fotos_galeria is not None:
        if set(fotos_galeria) - set(fotos):
            raise ErrorRedaccion('fotos_galeria incluye fotos que no son de esta noticia.')
        noticia.fotos.update(mostrar_en_galeria=False)
        noticia.fotos.filter(pk__in=fotos_galeria, en_contenido=False).update(mostrar_en_galeria=True)
        for orden, pk in enumerate(fotos_galeria):
            noticia.fotos.filter(pk=pk).update(orden=orden)
    if tags is not None:
        antes['tags'] = list(noticia.tags.values_list('nombre', flat=True))
        noticia.tags.set(_tags(tags, crear_tags_nuevos))
    noticia.save()
    _registrar(usuario, 'editar', noticia, antes=antes)
    _limpiar_cache()
    return ficha(noticia)


@transaction.atomic
def describir_foto(usuario, foto_id, texto_alternativo=None, pie=None, credito=None):
    foto = FotoNoticia.objects.filter(pk=foto_id).first()
    if foto is None:
        raise ErrorRedaccion(f'No existe la foto {foto_id}.')
    noticia = _obtener(foto.noticia_id, bloquear=True)
    foto.refresh_from_db()
    antes = {'titulo': foto.titulo, 'descripcion': foto.descripcion, 'credito': foto.credito}
    if texto_alternativo is not None:
        foto.titulo = _texto(strip_tags(texto_alternativo), 'El texto alternativo')
    if pie is not None:
        foto.descripcion = _texto(strip_tags(pie), 'El pie de foto')
    if credito is not None:
        foto.credito = _texto(strip_tags(credito), 'El crédito')
    foto.save(update_fields=['titulo', 'descripcion', 'credito'])
    if foto.en_contenido:
        # Rehace solo las figuras, sin tocar el resto del texto.
        noticia.contenido = FIGURA.sub(
            lambda m: figura(foto) if int(m.group(1)) == foto.pk else m.group(0), noticia.contenido
        )
        noticia.save()
    _registrar(usuario, 'describir_foto', noticia, foto=foto.pk, antes=antes)
    _limpiar_cache()
    return {**datos_foto(foto), 'version_noticia': noticia.actualizada_en.isoformat()}


def guardar_foto(usuario, noticia_id, datos, origen, texto_alternativo='', pie='', credito=''):
    extension = validar_imagen(datos)
    with transaction.atomic():
        noticia = _obtener(noticia_id, bloquear=True)
        cantidad = noticia.fotos.count()
        if cantidad >= MAX_FOTOS:
            raise ErrorRedaccion(f'La noticia ya tiene el máximo de {MAX_FOTOS} fotos.')
        nombre = f'{(noticia.slug or "foto")[:50]}-{secrets.token_hex(4)}.{extension}'
        foto = FotoNoticia(
            noticia=noticia, orden=cantidad, mostrar_en_galeria=False,
            titulo=_texto(strip_tags(texto_alternativo), 'El texto alternativo'),
            descripcion=_texto(strip_tags(pie), 'El pie de foto'),
            credito=_texto(strip_tags(credito), 'El crédito'),
        )
        foto.imagen = ContentFile(datos, name=nombre)
        foto.save()
        _registrar(usuario, 'agregar_foto', noticia, foto=foto.pk, origen=origen)
    return datos_foto(foto)


def agregar_foto_desde_url(usuario, noticia_id, url, **textos):
    _obtener(noticia_id)
    return guardar_foto(usuario, noticia_id, descargar_imagen(url), url[:300], **textos)


def pedir_enlace_fotos(usuario, noticia_id):
    noticia = _obtener(noticia_id)
    enlace, token = EnlaceFotos.crear(noticia, usuario)
    _registrar(usuario, 'pedir_enlace_fotos', noticia)
    return {
        'enlace': f'{settings.API_PUBLIC_URL}/subir-fotos/{token}/', 'vence': enlace.expira.isoformat(),
        'fotos_disponibles': max(0, MAX_FOTOS - noticia.fotos.count()),
    }


@transaction.atomic
def publicar(usuario, noticia_id, version):
    noticia = _obtener(noticia_id, bloquear=True)
    if noticia.estado == Noticia.PUBLICADA:
        return ficha(noticia)
    _revisar_version(noticia, version)
    if not strip_tags(noticia.contenido).strip():
        raise ErrorRedaccion('La noticia no tiene texto.')
    if not noticia.imagen:
        raise ErrorRedaccion('Falta la portada. Elígela con editar_noticia y portada_foto_id.')
    if noticia.estado == Noticia.BORRADOR:
        noticia.fecha_publicacion = timezone.now()
    noticia.estado = Noticia.PUBLICADA
    noticia.save()
    _registrar(usuario, 'publicar', noticia)
    _limpiar_cache()
    return ficha(noticia)


@transaction.atomic
def despublicar(usuario, noticia_id, version):
    noticia = _obtener(noticia_id, bloquear=True)
    if noticia.estado != Noticia.PUBLICADA:
        return ficha(noticia)
    _revisar_version(noticia, version)
    noticia.estado = Noticia.DESPUBLICADA
    noticia.save()
    _registrar(usuario, 'despublicar', noticia)
    _limpiar_cache()
    return ficha(noticia)
