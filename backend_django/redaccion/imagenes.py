"""Validación de fotos y descarga segura desde una URL pública."""
import ipaddress
import socket
import time
import warnings
from io import BytesIO
from urllib.parse import urljoin, urlsplit

import urllib3
from PIL import Image

from .errores import ErrorRedaccion

MAX_BYTES = 15 * 1024 * 1024
MAX_PIXELES = 50_000_000
FORMATOS = {'JPEG': 'jpg', 'PNG': 'png', 'WEBP': 'webp'}
TIEMPO_TOTAL = 20
MAX_REDIRECCIONES = 3


def validar_imagen(datos):
    """Devuelve la extensión si `datos` es una foto JPG, PNG o WEBP real."""
    if len(datos) > MAX_BYTES:
        raise ErrorRedaccion('La foto pesa más de 15 MB.')
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(BytesIO(datos), formats=list(FORMATOS)) as img:
                formato = img.format
                if img.width * img.height > MAX_PIXELES:
                    raise ErrorRedaccion('La foto tiene demasiados píxeles (máximo 50 millones).')
                img.load()
    except ErrorRedaccion:
        raise
    except Exception as exc:
        raise ErrorRedaccion('El archivo no es una foto JPG, PNG o WEBP válida.') from exc
    return FORMATOS[formato]


def _ip_publica(host, puerto):
    # Solo IPv4: evita las formas IPv6 que esconden direcciones internas.
    try:
        infos = socket.getaddrinfo(host, puerto, socket.AF_INET, socket.SOCK_STREAM)
    except (OSError, UnicodeError) as exc:
        raise ErrorRedaccion('No se pudo encontrar el servidor de esa URL.') from exc
    ips = {info[4][0] for info in infos}
    if not ips or not all(
        ipaddress.ip_address(ip).is_global and not ipaddress.ip_address(ip).is_multicast for ip in ips
    ):
        raise ErrorRedaccion('Esa URL apunta a una dirección no permitida.')
    return sorted(ips)[0]


def _abrir(url):
    try:
        partes = urlsplit(url)
        puerto = partes.port
    except ValueError as exc:
        raise ErrorRedaccion('La URL no es válida.') from exc
    if partes.scheme not in ('http', 'https') or not partes.hostname or partes.username or partes.password:
        raise ErrorRedaccion('La URL debe ser pública y empezar con https:// o http://.')
    esperado = 443 if partes.scheme == 'https' else 80
    if puerto not in (None, esperado):
        raise ErrorRedaccion('La URL usa un puerto no permitido.')
    ip = _ip_publica(partes.hostname, esperado)
    opciones = {'timeout': urllib3.Timeout(connect=5, read=8), 'retries': False}
    # Se conecta a la IP ya revisada, para que el DNS no pueda cambiar entremedio.
    if partes.scheme == 'https':
        pool = urllib3.HTTPSConnectionPool(
            ip, 443, server_hostname=partes.hostname, assert_hostname=partes.hostname,
            cert_reqs='CERT_REQUIRED', **opciones,
        )
    else:
        pool = urllib3.HTTPConnectionPool(ip, 80, **opciones)
    ruta = (partes.path or '/') + (f'?{partes.query}' if partes.query else '')
    return pool.request(
        'GET', ruta, preload_content=False, redirect=False,
        headers={'Host': partes.hostname, 'User-Agent': 'AdictosAlTechno/1.0', 'Accept': 'image/*'},
    )


def descargar_imagen(url):
    limite = time.monotonic() + TIEMPO_TOTAL
    try:
        for _ in range(MAX_REDIRECCIONES + 1):
            respuesta = _abrir(url)
            try:
                if respuesta.status in (301, 302, 303, 307, 308):
                    destino = respuesta.headers.get('Location')
                    if not destino:
                        raise ErrorRedaccion('La URL redirige a ninguna parte.')
                    url = urljoin(url, destino)
                    continue
                if respuesta.status != 200:
                    raise ErrorRedaccion(f'El servidor de la foto respondió {respuesta.status}.')
                datos = bytearray()
                for parte in respuesta.stream(64 * 1024, decode_content=True):
                    datos += parte
                    if len(datos) > MAX_BYTES:
                        raise ErrorRedaccion('La foto pesa más de 15 MB.')
                    if time.monotonic() > limite:
                        raise ErrorRedaccion('La descarga de la foto tardó demasiado.')
                return bytes(datos)
            finally:
                respuesta.close()
    except urllib3.exceptions.HTTPError as exc:
        raise ErrorRedaccion('No se pudo descargar la foto desde esa URL.') from exc
    raise ErrorRedaccion('La URL redirige demasiadas veces.')


def miniatura(campo, lado=480):
    """WEBP pequeño para que la IA pueda mirar la foto."""
    with campo.open('rb') as archivo, Image.open(archivo) as img:
        img = img.convert('RGB')
        img.thumbnail((lado, lado))
        salida = BytesIO()
        img.save(salida, 'WEBP', quality=60)
    return salida.getvalue()
