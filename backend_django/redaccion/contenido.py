"""Limpieza del HTML que manda la IA y conversión de las marcas [foto:ID]."""
import re
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlsplit

import nh3
from django.conf import settings

from .errores import ErrorRedaccion

MARCA = re.compile(r'\[foto:\s*(\d{1,12})\s*\]')
FIGURA = re.compile(r'<figure\b[^>]*\bdata-foto-id="(\d{1,12})"[^>]*>.*?</figure>', re.S | re.I)
PARRAFO_MARCA = re.compile(r'<p>(?:\s|&nbsp;|<br\s*/?>)*(\[foto:\s*\d{1,12}\s*\])(?:\s|&nbsp;|<br\s*/?>)*</p>')
IFRAME_VACIO = re.compile(r'<iframe(?![^>]*\ssrc=)[^>]*>.*?</iframe>', re.S)

ETIQUETAS = {
    'p', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'a', 'br', 'hr',
    'blockquote', 'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
    'figure', 'figcaption', 'img', 'iframe', 'div', 'span',
}
ATRIBUTOS = {
    'a': {'href', 'title'},
    'img': {'src', 'alt', 'width', 'height'},
    'iframe': {'src', 'width', 'height', 'allow', 'allowfullscreen', 'title'},
    'td': {'colspan', 'rowspan'},
    'th': {'colspan', 'rowspan'},
    'blockquote': {
        'class', 'data-instgrm-permalink', 'data-instgrm-version', 'data-instgrm-captioned',
    },
}
HOSTS_IFRAME = {
    'www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com',
    'open.spotify.com', 'w.soundcloud.com', 'bandcamp.com', 'www.instagram.com',
}
VACIAS = {'br', 'hr', 'img'}


def base_media():
    return (settings.MEDIA_PUBLIC_BASE_URL or settings.API_PUBLIC_URL).rstrip('/')


def url_foto(campo):
    return f'{base_media()}{campo.url}' if campo else None


def _imagen_propia(src):
    partes = urlsplit(src)
    if '..' in partes.path or not partes.path.startswith(settings.MEDIA_URL):
        return False
    if not partes.netloc:
        return not partes.scheme
    propios = {urlsplit(u).hostname for u in (base_media(), settings.API_PUBLIC_URL, settings.FRONTEND_URL)}
    return partes.scheme == 'https' and partes.hostname in propios


def a_marcas(html):
    """Lo que ve la IA: las fotos insertadas vuelven a ser marcas."""
    return FIGURA.sub(lambda m: f'[foto:{m.group(1)}]', html or '')


def limpiar(html):
    html = a_marcas(html).strip()
    if '<' not in html:
        parrafos = [p.strip() for p in re.split(r'\n\s*\n', html) if p.strip()]
        html = ''.join(f'<p>{p}</p>'.replace('\n', '<br>') for p in parrafos)

    externas = []

    def filtrar(etiqueta, atributo, valor):
        if etiqueta == 'img' and atributo == 'src' and not _imagen_propia(valor):
            externas.append(valor)
            return None
        if etiqueta == 'iframe' and atributo == 'src':
            partes = urlsplit(valor)
            if partes.scheme != 'https' or partes.hostname not in HOSTS_IFRAME:
                return None
        if etiqueta == 'blockquote' and atributo == 'class':
            return 'instagram-media' if 'instagram-media' in valor.split() else None
        return valor

    limpio = nh3.clean(
        html, tags=ETIQUETAS, attributes=ATRIBUTOS, attribute_filter=filtrar,
        url_schemes={'http', 'https', 'mailto'}, link_rel='noopener noreferrer',
    )
    if externas:
        raise ErrorRedaccion(
            'El texto trae imágenes de otros sitios. Agrégalas con agregar_foto_desde_url '
            'y ubícalas con la marca [foto:ID].'
        )
    return IFRAME_VACIO.sub('', limpio)


class _RevisorMarcas(HTMLParser):
    """Exige que cada marca quede suelta entre bloques, no dentro de otra etiqueta."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.abiertas = []

    def handle_starttag(self, tag, attrs):
        if tag not in VACIAS:
            self.abiertas.append(tag)

    def handle_endtag(self, tag):
        if tag in self.abiertas:
            while self.abiertas.pop() != tag:
                pass

    def handle_data(self, data):
        marca = MARCA.search(data)
        if marca and self.abiertas:
            raise ErrorRedaccion(
                f'La marca {marca.group(0)} debe ir sola entre dos párrafos, no dentro de una frase, lista o título.'
            )


def figura(foto):
    pie = escape(foto.descripcion or '')
    credito = escape(foto.credito or '')
    texto = ' '.join(t for t in (pie, f'<em>{credito}</em>' if credito else '') if t)
    leyenda = f'<figcaption>{texto}</figcaption>' if texto else ''
    return (
        f'<figure class="foto-noticia" data-foto-id="{foto.pk}">'
        f'<img src="{escape(url_foto(foto.imagen))}" alt="{escape(foto.titulo or "")}">{leyenda}</figure>'
    )


def armar(html, fotos):
    """Limpia `html` e inserta las fotos. Devuelve (html, ids usados)."""
    limpio = PARRAFO_MARCA.sub(r'\1', limpiar(html))
    revisor = _RevisorMarcas()
    revisor.feed(limpio)
    revisor.close()
    ids = [int(i) for i in MARCA.findall(limpio)]
    faltan = sorted(set(ids) - set(fotos))
    if faltan:
        raise ErrorRedaccion(f'Estas fotos no existen en la noticia: {", ".join(map(str, faltan))}.')
    if len(ids) != len(set(ids)):
        raise ErrorRedaccion('Hay una foto repetida en el texto.')
    return MARCA.sub(lambda m: figura(fotos[int(m.group(1))]), limpio), set(ids)
