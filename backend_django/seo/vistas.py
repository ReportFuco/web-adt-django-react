"""HTML inicial de cada página pública.

nginx manda aquí, con el prefijo `/_web`, lo que no es un archivo de `frontend/dist`. Se devuelve
el mismo `index.html` de Vite con los datos y el texto de la página; React lo reemplaza al cargar.
"""
import json
import re
from functools import lru_cache
from html import escape
from urllib.parse import urlsplit

import nh3
from django.conf import settings
from django.db.models import Max
from django.http import Http404, HttpResponse, HttpResponsePermanentRedirect
from django.views.decorators.clickjacking import xframe_options_sameorigin
from django.views.decorators.http import require_safe

from noticias.models import Entrevista, Evento, Noticia

from . import paginas

SOBRANTES = re.compile(
    r'<title>.*?</title>'
    r'|<meta\b(?=[^>]*\b(?:name="(?:description|robots|twitter:[^"]*)"|property="og:[^"]*"))[^>]*>'
    r'|<link\b(?=[^>]*\brel="canonical")[^>]*>',
    re.S | re.I,
)
RAIZ = '<div id="root"></div>'
# Rutas de la aplicación que existen, pero no deben salir en Google.
PRIVADAS = re.compile(r'login|register|forgot-password|reset-password/[^/]+/[^/]+|buscar')
ETIQUETAS = {
    'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'a', 'br', 'blockquote',
    'table', 'thead', 'tbody', 'tr', 'td', 'th', 'figure', 'figcaption',
}
MENU = (('/', 'Inicio'), ('/noticias', 'Noticias'), ('/eventos', 'Eventos'),
        ('/entrevistas', 'Entrevistas'), ('/cultura', 'Cultura'))


@lru_cache(maxsize=1)
def _leer_plantilla(modificada):
    return SOBRANTES.sub('', settings.FRONTEND_INDEX.read_text(encoding='utf-8'))


def _plantilla():
    # Se relee solo cuando un despliegue cambia el archivo.
    return _leer_plantilla(settings.FRONTEND_INDEX.stat().st_mtime_ns)


def _cabecera(seo, indexar):
    e = escape
    robots = 'index, follow, max-image-preview:large' if indexar else 'noindex, follow'
    lineas = [
        f'<title>{e(seo["title"])}</title>',
        f'<meta name="description" content="{e(seo["description"])}" />',
        f'<meta name="robots" content="{robots}" />',
    ]
    if indexar:
        lineas.append(f'<link rel="canonical" href="{e(seo["canonical"])}" />')
        lineas.append(f'<meta property="og:url" content="{e(seo["canonical"])}" />')
    for propiedad, valor in (
        ('og:type', seo['type']), ('og:site_name', paginas.MARCA), ('og:locale', 'es_CL'),
        ('og:title', seo['title']), ('og:description', seo['description']), ('og:image', seo['image']),
    ):
        lineas.append(f'<meta property="{propiedad}" content="{e(valor)}" />')
    for nombre, valor in (
        ('twitter:card', 'summary_large_image'), ('twitter:title', seo['title']),
        ('twitter:description', seo['description']), ('twitter:image', seo['image']),
    ):
        lineas.append(f'<meta name="{nombre}" content="{e(valor)}" />')
    if seo.get('schema'):
        datos = json.dumps(seo['schema'], ensure_ascii=False)
        datos = datos.replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')
        lineas.append(f'<script id="adt-jsonld" type="application/ld+json">{datos}</script>')
    return '\n    '.join(lineas)


def _responder(seo, cuerpo, estado=200, indexar=True):
    menu = ''.join(f'<li><a href="{ruta}">{nombre}</a></li>' for ruta, nombre in MENU)
    # El margen deja el texto bajo la primera pantalla: mientras carga React no se ve un
    # diseño a medias. Sin JavaScript, el margen se quita.
    previo = (
        '<div id="root"><noscript><style>#previo{padding-top:0!important}</style></noscript>'
        f'<div id="previo" class="wrap" style="padding-top:100vh"><nav><ul>{menu}</ul></nav>'
        f'<main class="rich-content">{cuerpo}</main></div></div>'
    )
    html = _plantilla().replace('</head>', f'  {_cabecera(seo, indexar)}\n  </head>', 1).replace(RAIZ, previo, 1)
    respuesta = HttpResponse(html, status=estado)
    respuesta['Cache-Control'] = 'no-cache'
    # Los valores estrictos de Django rompen los videos de YouTube y los anuncios.
    respuesta['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    respuesta['Cross-Origin-Opener-Policy'] = 'unsafe-none'
    if not indexar:
        respuesta['X-Robots-Tag'] = 'noindex'
    return respuesta


def _enlaces(titulo, elementos):
    filas = ''.join(f'<li><a href="{escape(ruta)}">{escape(nombre)}</a></li>' for ruta, nombre in elementos)
    return f'<h2>{escape(titulo)}</h2><ul>{filas}</ul>' if filas else ''


def _noticias(cantidad, excepto=None):
    consulta = Noticia.objects.publicadas().exclude(slug=None).exclude(pk=excepto).order_by('-fecha_publicacion')
    return [(paginas.ruta_noticia(n), n.titulo) for n in consulta.only('id', 'slug', 'titulo')[:cantidad]]


def _eventos(cantidad, excepto=None):
    consulta = Evento.objects.exclude(slug=None).exclude(pk=excepto).annotate(ultima=Max('fechas__fecha'))
    consulta = consulta.order_by('-ultima', '-id').only('id', 'slug', 'nombre')
    return [(paginas.ruta_evento(e), e.nombre) for e in consulta[:cantidad]]


def _entrevistas(cantidad, excepto=None):
    consulta = Entrevista.objects.exclude(slug=None).exclude(pk=excepto).order_by('-fecha_publicacion', '-id')
    return [(paginas.ruta_entrevista(e), e.artista) for e in consulta.only('id', 'slug', 'artista')[:cantidad]]


def _fija(ruta):
    seo = paginas.seo_fija(ruta)
    cuerpo = f'<h1>{escape(paginas.FIJAS[ruta][2])}</h1><p>{escape(seo["description"])}</p>'
    if ruta in ('', 'noticias'):
        cuerpo += _enlaces('Noticias', _noticias(10 if ruta == '' else 200))
    if ruta in ('', 'eventos'):
        cuerpo += _enlaces('Eventos', _eventos(10 if ruta == '' else 200))
    if ruta in ('', 'entrevistas'):
        cuerpo += _enlaces('Entrevistas', _entrevistas(10 if ruta == '' else 200))
    return _responder(seo, cuerpo)


def _articulo(seo, titulo, datos, contenido, relacionados):
    limpio = nh3.clean(
        re.sub(r'\[/?instagram\]', '', contenido or ''), tags=ETIQUETAS, attributes={'a': {'href'}},
        clean_content_tags={'script', 'style'}, url_schemes={'http', 'https', 'mailto'},
    )
    imagen = '' if seo['image'] == paginas.IMAGEN else (
        f'<img src="{escape(seo["image"])}" alt="{escape(titulo)}" loading="lazy" />'
    )
    detalle = ''.join(f'<p>{escape(d)}</p>' for d in datos if d)
    return _responder(seo, f'<article><h1>{escape(titulo)}</h1>{detalle}{imagen}{limpio}</article>{relacionados}')


def _numero(valor):
    return int(valor) if valor.isascii() and valor.isdigit() and len(valor) < 10 else None


def _buscar(consulta, numero, slug):
    """El nombre manda; si cambió, sirve el número de la dirección."""
    consulta = consulta.exclude(slug=None)
    encontrado = consulta.filter(slug=slug).first() if slug else None
    if encontrado is None and numero is not None:
        encontrado = consulta.filter(pk=numero).first()
    return encontrado


def _no_existe():
    seo = {
        'title': f'Página no encontrada | {paginas.MARCA}', 'description': paginas.DESCRIPCION,
        'image': paginas.IMAGEN, 'type': 'website',
    }
    return _responder(seo, '<h1>Página no encontrada</h1>', estado=404, indexar=False)


def _exigir_sitio(request):
    # El prefijo solo lo usa nginx para la web: en el dominio de la API sería contenido duplicado.
    if request.get_host().split(':')[0] != urlsplit(paginas.SITIO).hostname:
        raise Http404


def _mover(request, ruta):
    parametros = request.META.get('QUERY_STRING', '')
    return HttpResponsePermanentRedirect(f'{paginas.SITIO}{ruta}{"?" + parametros if parametros else ""}')


@require_safe
@xframe_options_sameorigin
def pagina(request, ruta=''):
    _exigir_sitio(request)
    limpia = ruta.strip('/')
    if limpia != ruta and (limpia in paginas.FIJAS or PRIVADAS.fullmatch(limpia)):
        return _mover(request, f'/{limpia}')
    if limpia in paginas.FIJAS:
        return _fija(limpia)
    if PRIVADAS.fullmatch(limpia):
        seo = {**paginas.seo_fija(''), 'schema': None}
        return _responder(seo, f'<h1>{paginas.MARCA}</h1>', indexar=False)

    seccion, *resto = limpia.split('/')
    if seccion in ('noticias', 'eventos') and 1 <= len(resto) <= 2:
        numero, slug = _numero(resto[0]), resto[1] if len(resto) == 2 else ''
        if seccion == 'noticias':
            consulta = Noticia.objects.publicadas().select_related('autor').prefetch_related('tags')
            objeto, ruta_de = _buscar(consulta, numero, slug), paginas.ruta_noticia
        else:
            consulta = Evento.objects.prefetch_related('tags', 'fechas')
            objeto, ruta_de = _buscar(consulta, numero, slug), paginas.ruta_evento
    elif seccion == 'entrevistas' and len(resto) == 1:
        objeto = _buscar(Entrevista.objects.prefetch_related('tags'), None, resto[0])
        ruta_de = paginas.ruta_entrevista
    else:
        return _no_existe()
    if objeto is None:
        return _no_existe()
    if f'/{ruta}' != ruta_de(objeto):
        return _mover(request, ruta_de(objeto))

    if seccion == 'noticias':
        return _articulo(
            paginas.seo_noticia(objeto), objeto.titulo, [f'{objeto.fecha_publicacion:%d-%m-%Y}'],
            objeto.contenido, _enlaces('Más noticias', _noticias(6, objeto.pk)),
        )
    if seccion == 'eventos':
        fechas = ', '.join(
            f'{f.fecha:%d-%m-%Y}' + (f' {f.hora:%H:%M}' if f.hora else '') for f in objeto.fechas.all()
        )
        situacion = '' if objeto.situacion == Evento.PROGRAMADO else objeto.get_situacion_display()
        return _articulo(
            paginas.seo_evento(objeto), objeto.nombre,
            [situacion, fechas, objeto.lugar, objeto.direccion, objeto.artistas],
            objeto.descripcion, _enlaces('Más eventos', _eventos(6, objeto.pk)),
        )
    return _articulo(
        paginas.seo_entrevista(objeto), objeto.artista,
        [f'{objeto.fecha_publicacion:%d-%m-%Y}', objeto.cita_destacada],
        objeto.contenido, _enlaces('Más entrevistas', _entrevistas(6, objeto.pk)),
    )


@require_safe
def mapa_del_sitio(request):
    _exigir_sitio(request)
    urls = [(f'/{ruta}', None) for ruta in paginas.FIJAS]
    noticias = Noticia.objects.publicadas().exclude(slug=None).order_by('-fecha_publicacion')
    urls += [(paginas.ruta_noticia(n), max(n.actualizada_en, n.fecha_publicacion)) for n in noticias]
    # Los eventos no guardan cuándo se editaron: sin fecha es mejor que una inventada.
    urls += [(paginas.ruta_evento(e), None) for e in Evento.objects.exclude(slug=None).order_by('-id')]
    urls += [
        (paginas.ruta_entrevista(e), e.fecha_publicacion)
        for e in Entrevista.objects.exclude(slug=None).order_by('-fecha_publicacion')
    ]
    filas = ''.join(
        f'  <url><loc>{escape(paginas.SITIO + ruta)}</loc>'
        + (f'<lastmod>{fecha.isoformat()}</lastmod>' if fecha else '') + '</url>\n'
        for ruta, fecha in urls
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{filas}</urlset>\n'
    )
    return HttpResponse(xml, content_type='application/xml; charset=utf-8')
