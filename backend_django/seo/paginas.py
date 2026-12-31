"""Título, descripción y datos estructurados de cada página.

Única fuente: el HTML inicial (`vistas.py`) y la API (campo `seo` del detalle, que usa
`Seo.jsx`) salen de aquí, para que Google vea lo mismo antes y después del JavaScript.
"""
import re
from datetime import datetime
from html import unescape
from zoneinfo import ZoneInfo

from django.conf import settings
from django.utils.html import strip_tags

from redaccion.contenido import url_foto

SITIO = settings.FRONTEND_URL.rstrip('/')
MARCA = 'Adictos al Techno'
IMAGEN = f'{SITIO}/logo-social.jpg'
ORGANIZACION = {
    '@type': 'Organization',
    'name': MARCA,
    'url': f'{SITIO}/',
    'logo': {'@type': 'ImageObject', 'url': IMAGEN},
}
SITUACIONES = {
    'programado': 'EventScheduled',
    'cancelado': 'EventCancelled',
    'aplazado': 'EventPostponed',
    'reprogramado': 'EventRescheduled',
}
POR_CONFIRMAR = re.compile(r'\bpor conf', re.I)

# ruta: (título, descripción, encabezado). Los textos se repiten en el <Seo> de cada página.
FIJAS = {
    '': (
        'Adictos al Techno | Noticias de techno, eventos y cultura electrónica',
        'Noticias de techno, eventos electrónicos, entrevistas y cultura club en Chile y el mundo. '
        'Sigue la escena techno, artistas, lanzamientos y festivales en Adictos al Techno.',
        'Adictos al Techno: noticias, eventos y cultura electrónica',
    ),
    'noticias': (
        'Noticias de techno y música electrónica | Adictos al Techno',
        'Últimas noticias de techno, lanzamientos, artistas, festivales y cultura electrónica en Chile y el mundo.',
        'Últimas noticias de techno',
    ),
    'eventos': (
        'Eventos techno y música electrónica | Adictos al Techno',
        'Agenda de eventos, fiestas y festivales de techno y música electrónica en Chile y el mundo.',
        'Calendario de eventos',
    ),
    'entrevistas': (
        'Entrevistas de techno y cultura electrónica | Adictos al Techno',
        'Conversaciones con DJs, productores, artistas y protagonistas de la cultura techno en Chile '
        'y el circuito internacional.',
        'Voces de la escena',
    ),
    'cultura': (
        'Cultura y galería techno | Adictos al Techno',
        'Fotografía documental de la escena techno: eventos, noticias y entrevistas en imágenes.',
        'Cultura',
    ),
    'politica-editorial': ('Política editorial | Adictos al Techno', None, 'Política editorial'),
    'creditos-fotograficos': ('Créditos fotográficos | Adictos al Techno', None, 'Créditos fotográficos'),
    'politica-de-privacidad': ('Política de privacidad | Adictos al Techno', None, 'Política de privacidad'),
}
DESCRIPCION = (
    'Noticias de techno, eventos, entrevistas y cultura electrónica en Chile y el mundo. '
    'Adictos al Techno cubre lanzamientos, artistas, festivales y escena club.'
)


def texto(html):
    sin_codigo = re.sub(r'<(script|style)\b.*?</\1>', ' ', html or '', flags=re.S | re.I)
    separado = re.sub(r'<(?=/?(?:p|br|h\d|li|div|figure|figcaption|tr|td)\b)', ' <', sin_codigo, flags=re.I)
    limpio = re.sub(r'\[/?instagram\]|https?://\S+', ' ', unescape(strip_tags(separado)))
    return ' '.join(limpio.split())


def extracto(html, largo=160):
    completo = texto(html)
    if len(completo) <= largo:
        return completo
    return completo[:largo - 1].rsplit(' ', 1)[0].rstrip(' ,;:.') + '…'


def ruta_noticia(noticia):
    return f'/noticias/{noticia.pk}/{noticia.slug}'


def ruta_evento(evento):
    return f'/eventos/{evento.pk}/{evento.slug}'


def ruta_entrevista(entrevista):
    return f'/entrevistas/{entrevista.slug}'


def _sin_vacios(datos):
    return {clave: valor for clave, valor in datos.items() if valor not in (None, '', [], {})}


def _persona(nombre):
    if not nombre or nombre.strip().lower() == MARCA.lower():
        return {'@type': 'Organization', 'name': MARCA, 'url': f'{SITIO}/'}
    return {'@type': 'Person', 'name': nombre.strip()}


def _migas(seccion, ruta_seccion, titulo, url):
    pasos = [('Inicio', f'{SITIO}/'), (seccion, f'{SITIO}{ruta_seccion}'), (titulo, url)]
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': n, 'name': nombre, 'item': destino}
            for n, (nombre, destino) in enumerate(pasos, 1)
        ],
    }


def _etiquetas(objeto):
    return ', '.join(tag.nombre for tag in objeto.tags.all())


def _pagina(titulo, descripcion, url, imagen, schema):
    return {
        'title': titulo, 'description': descripcion, 'canonical': url,
        'image': imagen or IMAGEN, 'type': 'article', 'schema': schema,
    }


def seo_noticia(noticia):
    url = SITIO + ruta_noticia(noticia)
    imagen = url_foto(noticia.imagen)
    descripcion = extracto(noticia.contenido) or 'Lee la noticia completa en Adictos al Techno.'
    editada = noticia.actualizada_en
    articulo = _sin_vacios({
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        'headline': noticia.titulo,
        'description': descripcion,
        'image': [imagen] if imagen else None,
        'datePublished': noticia.fecha_publicacion.isoformat(),
        'dateModified': max(editada, noticia.fecha_publicacion).isoformat() if editada else None,
        'author': [_persona(noticia.autor.get_full_name() or noticia.autor.username)],
        'mainEntityOfPage': url,
        'keywords': _etiquetas(noticia),
        'publisher': ORGANIZACION,
        'inLanguage': 'es-CL',
    })
    return _pagina(
        f'{noticia.titulo} | {MARCA}', descripcion, url, imagen,
        [articulo, _migas('Noticias', '/noticias', noticia.titulo, url)],
    )


def _momento(fecha, pais):
    if not fecha.hora:
        return fecha.fecha.isoformat()
    momento = datetime.combine(fecha.fecha, fecha.hora)
    if pais == 'CL':
        momento = momento.replace(tzinfo=ZoneInfo('America/Santiago'))
    return momento.isoformat()


def seo_evento(evento):
    url = SITIO + ruta_evento(evento)
    imagen = url_foto(evento.imagen)
    descripcion = extracto(evento.descripcion) or f'Detalles del evento techno {evento.nombre}.'
    fechas = sorted(evento.fechas.all(), key=lambda f: (f.fecha, f.pk))
    schema = [_migas('Eventos', '/eventos', evento.nombre, url)]

    # Google exige fecha y lugar: sin ellos es mejor no declarar el evento.
    if fechas and evento.lugar and not POR_CONFIRMAR.search(evento.lugar):
        direccion = evento.direccion if not POR_CONFIRMAR.search(evento.direccion or '') else None
        schema.insert(0, _sin_vacios({
            '@context': 'https://schema.org',
            '@type': 'MusicEvent',
            'name': evento.nombre,
            'description': descripcion,
            'startDate': _momento(fechas[0], evento.pais),
            'endDate': fechas[-1].fecha.isoformat() if len(fechas) > 1 else None,
            'eventAttendanceMode': 'https://schema.org/OfflineEventAttendanceMode',
            'eventStatus': f'https://schema.org/{SITUACIONES[evento.situacion]}',
            'image': [imagen] if imagen else None,
            'url': url,
            'location': {
                '@type': 'Place',
                'name': evento.lugar,
                'address': _sin_vacios({
                    '@type': 'PostalAddress',
                    'streetAddress': direccion or evento.lugar,
                    'addressLocality': evento.ciudad,
                    'addressCountry': evento.pais,
                }),
            },
            'performer': [
                {'@type': 'PerformingGroup', 'name': nombre.strip()}
                for nombre in evento.artistas.split(',') if nombre.strip()
            ],
            'organizer': {'@type': 'Organization', 'name': evento.organizacion} if evento.organizacion else None,
            'offers': {'@type': 'Offer', 'url': evento.website}
            if (evento.website or '').startswith('https://') else None,
            'keywords': _etiquetas(evento),
        }))
    return _pagina(f'{evento.nombre} | {MARCA}', descripcion, url, imagen, schema)


def seo_entrevista(entrevista):
    url = SITIO + ruta_entrevista(entrevista)
    imagen = url_foto(entrevista.imagen_portada)
    descripcion = (
        extracto(entrevista.cita_destacada) or extracto(entrevista.contenido)
        or f'Entrevista a {entrevista.artista} en Adictos al Techno.'
    )
    articulo = _sin_vacios({
        '@context': 'https://schema.org',
        '@type': 'Article',
        'headline': entrevista.artista,
        'description': descripcion,
        'image': [imagen] if imagen else None,
        'datePublished': entrevista.fecha_publicacion.isoformat(),
        'author': [_persona(entrevista.periodista)],
        'mainEntityOfPage': url,
        'keywords': _etiquetas(entrevista),
        'publisher': ORGANIZACION,
        'inLanguage': 'es-CL',
    })
    return _pagina(
        f'{entrevista.artista} | Entrevista | {MARCA}', descripcion, url, imagen,
        [articulo, _migas('Entrevistas', '/entrevistas', entrevista.artista, url)],
    )


def seo_fija(ruta):
    titulo, descripcion, encabezado = FIJAS[ruta]
    url = f'{SITIO}/{ruta}'
    schema = None
    if ruta == '':
        schema = [
            {
                '@context': 'https://schema.org', '@type': 'WebSite', 'name': MARCA, 'url': url,
                'inLanguage': 'es-CL', 'description': descripcion,
            },
            {'@context': 'https://schema.org', **ORGANIZACION},
        ]
    elif descripcion:
        schema = [{
            '@context': 'https://schema.org', '@type': 'CollectionPage',
            'name': titulo.split(' | ')[0], 'url': url, 'inLanguage': 'es-CL',
        }]
    return {
        'title': titulo, 'description': descripcion or DESCRIPCION, 'canonical': url,
        'image': IMAGEN, 'type': 'website', 'schema': schema,
    }
