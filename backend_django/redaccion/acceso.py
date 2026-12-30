"""Quién puede conectarse por OAuth: clientes de Claude y usuarios staff."""
import json
from urllib.parse import urlsplit

from django.core.cache import cache
from django.shortcuts import render
from oauth2_provider.views import AuthorizationView

REDIRECCIONES = {
    'https://claude.ai/api/mcp/auth_callback',
    'https://claude.com/api/mcp/auth_callback',
}
REGISTROS_POR_HORA = 20


def redireccion_permitida(uri):
    if uri in REDIRECCIONES:
        return True
    try:
        partes = urlsplit(uri)
        partes.port
    except (ValueError, AttributeError):
        return False
    # Claude Code recibe la respuesta en el propio computador del administrador.
    return (
        partes.scheme == 'http' and partes.hostname in ('localhost', '127.0.0.1')
        and not partes.username and not partes.query and not partes.fragment and partes.path == '/callback'
    )


class PermisoRegistroClaude:
    def has_permission(self, request):
        ip = request.META.get('HTTP_X_REAL_IP') or request.META.get('REMOTE_ADDR', '')
        clave = f'redaccion:registro:{ip}'
        cache.add(clave, 0, 3600)
        try:
            if cache.incr(clave) > REGISTROS_POR_HORA:
                return False
        except ValueError:
            pass
        try:
            datos = json.loads(request.body)
            uris = datos['redirect_uris']
        except (ValueError, KeyError, TypeError):
            return False
        return (
            isinstance(uris, list) and 0 < len(uris) <= 5
            and all(isinstance(u, str) and redireccion_permitida(u) for u in uris)
            and datos.get('token_endpoint_auth_method') == 'none'
        )


class AutorizarStaffView(AuthorizationView):
    def dispatch(self, request, *args, **kwargs):
        if request.user.is_authenticated and not request.user.is_staff:
            return render(request, 'redaccion/mensaje.html', {
                'titulo': 'Sin permiso', 'mensaje': 'Tu cuenta no es de administrador.',
            }, status=403)
        return super().dispatch(request, *args, **kwargs)
