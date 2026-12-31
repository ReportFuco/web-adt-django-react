from django.urls import path

from . import vistas

urlpatterns = [
    path('_web/sitemap.xml', vistas.mapa_del_sitio),
    path('_web/', vistas.pagina),
    path('_web/<path:ruta>', vistas.pagina),
]
