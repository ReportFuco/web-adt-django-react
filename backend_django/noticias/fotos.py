"""Fotos livianas para celular: recortes que se crean la primera vez que se piden.

`/media/_v/<variante>/<ruta original>.webp` lo sirve nginx si ya existe; si no,
llega a `FotoLivianaView`, que lo crea y lo deja guardado (docs/nginx).
"""
import os
import tempfile
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404
from django.views import View
from PIL import Image, ImageOps

CARPETA = '_v'
CARPETAS = ('noticias', 'eventos', 'entrevistas')
EXTENSIONES = {'.webp', '.jpg', '.jpeg', '.png'}
CALIDAD = 78

# Lista cerrada, para que nadie pueda llenar el disco pidiendo tamaños.
# La copia del frontend está en frontend/src/utils/fotos.js.
PROPORCIONES = {'45': 4 / 5, '11': 1, '43': 4 / 3, 'w': None}
ANCHOS = {'45': (400, 640, 800), '11': (160, 320, 640), '43': (320, 640), 'w': (800,)}
VARIANTES = {f'{forma}-{ancho}': (PROPORCIONES[forma], ancho) for forma, anchos in ANCHOS.items() for ancho in anchos}


def crear_foto_liviana(origen, destino, variante):
    """Quita solo los costados que sobran (el alto queda entero, así funciona
    `object-position` vertical) y achica. Nunca agranda."""
    proporcion, ancho = VARIANTES[variante]
    with Image.open(origen) as original:
        img = ImageOps.exif_transpose(original).convert('RGB')
    if proporcion and img.width > img.height * proporcion:
        nuevo = max(1, round(img.height * proporcion))
        izquierda = (img.width - nuevo) // 2
        img = img.crop((izquierda, 0, izquierda + nuevo, img.height))
    if img.width > ancho:
        img = img.resize((ancho, max(1, round(img.height * ancho / img.width))), Image.Resampling.LANCZOS)

    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    # Se escribe aparte y se renombra: nadie alcanza a leer una foto a medias.
    fd, temporal = tempfile.mkstemp(dir=destino.parent, suffix='.tmp')
    try:
        with os.fdopen(fd, 'wb') as archivo:
            img.save(archivo, 'WEBP', quality=CALIDAD, method=5)
        os.chmod(temporal, 0o644)
        os.replace(temporal, destino)
    except BaseException:
        Path(temporal).unlink(missing_ok=True)
        raise


class FotoLivianaView(View):
    http_method_names = ['get', 'head']

    def get(self, request, variante, ruta):
        raiz = Path(settings.MEDIA_ROOT).resolve()
        if variante not in VARIANTES or '\0' in ruta:
            raise Http404
        origen = (raiz / ruta).resolve()
        if not origen.is_relative_to(raiz) or origen.suffix.lower() not in EXTENSIONES:
            raise Http404
        relativa = origen.relative_to(raiz)
        if relativa.parts[0] not in CARPETAS or not origen.is_file():
            raise Http404

        destino = raiz / CARPETA / variante / f'{relativa}.webp'
        if not destino.is_file():
            try:
                crear_foto_liviana(origen, destino, variante)
            except (OSError, ValueError, Image.DecompressionBombError) as error:
                raise Http404 from error
        respuesta = FileResponse(destino.open('rb'), content_type='image/webp')
        respuesta['Cache-Control'] = 'public, max-age=604800'
        return respuesta
