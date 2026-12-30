from django.urls import include, path
from oauth2_provider import views as oauth
from oauth2_provider.urls import metadata_urlpatterns

from .acceso import AutorizarStaffView
from .vistas import SubirFotosView, vista_previa

# Solo lo que Claude necesita: sin gestión de aplicaciones ni otros flujos.
oauth_urls = metadata_urlpatterns + [
    path('oauth/authorize/', AutorizarStaffView.as_view(), name='authorize'),
    path('oauth/token/', oauth.TokenView.as_view(), name='token'),
    path('oauth/revoke_token/', oauth.RevokeTokenView.as_view(), name='revoke-token'),
    path('oauth/register/', oauth.DynamicClientRegistrationView.as_view(), name='dcr-register'),
    path(
        'oauth/register/<str:client_id>/',
        oauth.DynamicClientRegistrationManagementView.as_view(), name='dcr-register-management',
    ),
]

urlpatterns = [
    path('', include((oauth_urls, 'oauth2_provider'))),
    path('subir-fotos/<str:token>/', SubirFotosView.as_view(), name='subir-fotos'),
    path('vista-previa/<str:token>/', vista_previa, name='vista-previa'),
]
