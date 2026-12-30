from django.http import JsonResponse
from django.shortcuts import render
from django.utils.decorators import method_decorator
from django.utils.safestring import mark_safe
from django.views import View
from django.views.decorators.csrf import csrf_exempt

from .contenido import url_foto
from .errores import ErrorRedaccion
from .imagenes import MAX_BYTES
from .models import EnlaceFotos
from .servicios import MAX_FOTOS, guardar_foto, noticia_de_vista


def _privada(respuesta, csp):
    respuesta['Cache-Control'] = 'no-store'
    respuesta['X-Robots-Tag'] = 'noindex, nofollow'
    respuesta['Referrer-Policy'] = 'no-referrer'
    respuesta['Content-Security-Policy'] = csp
    return respuesta


CERRADA = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"


def _vencido(request):
    return _privada(render(request, 'redaccion/mensaje.html', {
        'titulo': 'Enlace vencido', 'mensaje': 'Pídele a Claude un enlace nuevo.',
    }, status=404), CERRADA)


# El enlace mismo es la credencial: no usa cookies, así que CSRF no aplica.
@method_decorator(csrf_exempt, name='dispatch')
class SubirFotosView(View):
    def get(self, request, token):
        enlace = EnlaceFotos.vigente(token)
        if enlace is None:
            return _vencido(request)
        return _privada(
            render(request, 'redaccion/subir.html', {
                'noticia': enlace.noticia, 'maximo': MAX_FOTOS, 'max_bytes': MAX_BYTES,
            }),
            f"{CERRADA}; script-src 'unsafe-inline'; connect-src 'self'; img-src blob:",
        )

    def post(self, request, token):
        enlace = EnlaceFotos.vigente(token)
        if enlace is None:
            return JsonResponse({'error': 'El enlace venció.'}, status=404)
        archivo = request.FILES.get('foto')
        if archivo is None:
            return JsonResponse({'error': 'Falta el archivo "foto".'}, status=400)
        if archivo.size > MAX_BYTES:
            return JsonResponse({'error': 'La foto pesa más de 15 MB.'}, status=400)
        try:
            foto = guardar_foto(
                enlace.usuario, enlace.noticia_id, archivo.read(), 'enlace',
                pie=request.POST.get('pie', ''), credito=request.POST.get('credito', ''),
            )
        except ErrorRedaccion as error:
            return JsonResponse({'error': str(error)}, status=400)
        return JsonResponse({'id': foto['id'], 'marca': foto['marca']}, status=201)


def vista_previa(request, token):
    noticia = noticia_de_vista(token)
    if noticia is None:
        return _vencido(request)
    return _privada(
        render(request, 'redaccion/vista_previa.html', {
            # Viene limpio desde contenido.armar; la CSP impide además ejecutar scripts.
            'noticia': noticia, 'contenido': mark_safe(noticia.contenido), 'portada': url_foto(noticia.imagen),
            'galeria': [(url_foto(f.imagen), f.titulo or '') for f in noticia.fotos.filter(mostrar_en_galeria=True)],
        }),
        f"{CERRADA}; img-src https: http://127.0.0.1:*; frame-src https://www.youtube.com https://www.youtube-nocookie.com "
        'https://player.vimeo.com https://open.spotify.com https://w.soundcloud.com https://bandcamp.com',
    )
