import base64
import hashlib
import json
import secrets
import shutil
import tempfile
from datetime import timedelta
from io import BytesIO
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from django.conf import settings
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from oauth2_provider.models import get_access_token_model
from PIL import Image

from noticias.models import FotoNoticia, Noticia, Tag

from . import servicios
from .acceso import redireccion_permitida
from .contenido import armar, limpiar
from .errores import ErrorRedaccion
from .imagenes import _abrir, descargar_imagen, validar_imagen
from .models import EnlaceFotos, RegistroIA

MEDIA = tempfile.mkdtemp(prefix='adt-tests-')
CALLBACK = 'https://claude.ai/api/mcp/auth_callback'


def foto(formato='JPEG', lado=(60, 40), exif=None):
    salida = BytesIO()
    Image.new('RGB', lado, 'red').save(salida, formato, **({'exif': exif} if exif else {}))
    return salida.getvalue()


@override_settings(MEDIA_ROOT=MEDIA)
class Base(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_user('editora', password='x', is_staff=True)

    def borrador(self, contenido='<p>Uno</p><p>Dos</p>', clave='clave-de-prueba', **kw):
        return servicios.crear_borrador(self.admin, clave, 'Título de prueba', contenido, **kw)


class ContenidoTests(Base):
    def test_quita_scripts_eventos_y_enlaces_peligrosos(self):
        html = limpiar(
            '<p onclick="x()">Hola<script>alert(1)</script></p><a href="javascript:x()">a</a>'
            '<iframe src="https://malo.example/x"></iframe><iframe src="https://www.youtube.com/embed/a"></iframe>'
        )
        for malo in ('script', 'onclick', 'javascript', 'malo.example', 'alert'):
            self.assertNotIn(malo, html)
        self.assertIn('youtube.com/embed/a', html)

    def test_texto_plano_se_vuelve_parrafos(self):
        self.assertEqual(limpiar('Uno\n\nDos'), '<p>Uno</p><p>Dos</p>')

    def test_rechaza_imagenes_externas(self):
        for src in ('https://otro.example/a.jpg', 'https://otro.example/media/a.jpg', '//otro.example/media/a.jpg'):
            with self.assertRaises(ErrorRedaccion):
                limpiar(f'<p><img src="{src}"></p>')
        self.assertIn('<img', limpiar(f'<p><img src="{settings.FRONTEND_URL}/media/noticias/a.webp"></p>'))

    def test_marca_dentro_de_frase_se_rechaza(self):
        for html in ('<p>hola [foto:1] chao</p>', '<ul><li>[foto:1]</li></ul>'):
            with self.assertRaisesMessage(ErrorRedaccion, 'debe ir sola'):
                armar(html, {1: FotoNoticia(pk=1)})


class NoticiaTests(Base):
    def test_borrador_no_se_filtra_por_ninguna_via(self):
        tag = Tag.objects.create(nombre='Techno')
        n = self.borrador(tags=['techno'])
        servicios.guardar_foto(self.admin, n['id'], foto(), 'test')
        noticia = Noticia.objects.get(pk=n['id'])
        noticia.fotos.update(mostrar_en_galeria=True)
        noticia.comentarios.create(autor=self.admin, contenido='oculto')
        self.assertEqual(self.client.get(f'/api/noticias/{noticia.slug}/').status_code, 404)
        for ruta in ('/api/noticias/', '/api/galeria/', '/api/buscar/?q=prueba', f'/api/buscar/?q={tag.nombre}',
                     '/api/comentarios/', f'/api/comentarios/?noticia={noticia.pk}'):
            self.assertEqual(self.client.get(ruta).json()['count'], 0, ruta)

    def test_ciclo_completo_con_foto_entre_parrafos(self):
        n = self.borrador()
        f1 = servicios.guardar_foto(self.admin, n['id'], foto(), 'test', pie='En <b>vivo</b> & fuerte', credito='Ana')
        f2 = servicios.guardar_foto(self.admin, n['id'], foto(), 'test')
        n = servicios.editar(
            self.admin, n['id'], n['version'], contenido=f'<p>Uno</p><p>{f1["marca"]}</p><p>Dos</p>',
            portada_foto_id=f1['id'], fotos_galeria=[f2['id']],
        )
        self.assertIn(f'<p>Uno</p>{f1["marca"]}<p>Dos</p>', n['contenido'])
        antes = Noticia.objects.get(pk=n['id']).fecha_publicacion
        n = servicios.publicar(self.admin, n['id'], n['version'])
        noticia = Noticia.objects.get(pk=n['id'])
        self.assertGreater(noticia.fecha_publicacion, antes)
        api = self.client.get(f'/api/noticias/{noticia.slug}/').json()
        self.assertIn('En vivo &amp; fuerte', api['contenido'])
        self.assertLess(api['contenido'].index('Uno'), api['contenido'].index('<figure'))
        self.assertLess(api['contenido'].index('<figure'), api['contenido'].index('Dos'))
        self.assertEqual([f['id'] for f in api['fotos']], [f2['id']])
        # Editar solo el texto alrededor conserva la figura, y despublicar mantiene la fecha.
        n = servicios.editar(self.admin, n['id'], n['version'], contenido=n['contenido'] + '<p>Tres</p>')
        servicios.describir_foto(self.admin, f1['id'], pie='Nuevo pie')
        noticia.refresh_from_db()
        self.assertIn('Nuevo pie', noticia.contenido)
        n = servicios.ver(n['id'])
        n = servicios.despublicar(self.admin, n['id'], n['version'])
        self.assertEqual(self.client.get(f'/api/noticias/{noticia.slug}/').status_code, 404)
        servicios.publicar(self.admin, n['id'], n['version'])
        self.assertEqual(Noticia.objects.get(pk=n['id']).fecha_publicacion, noticia.fecha_publicacion)
        self.assertEqual(
            set(RegistroIA.objects.values_list('accion', flat=True)),
            {'crear_borrador', 'agregar_foto', 'editar', 'publicar', 'describir_foto', 'despublicar'},
        )

    def test_reintento_no_duplica(self):
        self.assertEqual(self.borrador()['id'], self.borrador()['id'])
        self.assertEqual(Noticia.objects.count(), 1)

    def test_version_antigua_se_rechaza(self):
        n = self.borrador()
        servicios.editar(self.admin, n['id'], n['version'], titulo='Otro')
        for accion in (servicios.editar, servicios.publicar):
            with self.assertRaisesMessage(ErrorRedaccion, 'cambió'):
                accion(self.admin, n['id'], n['version'])

    def test_no_publica_sin_portada(self):
        n = self.borrador()
        with self.assertRaisesMessage(ErrorRedaccion, 'portada'):
            servicios.publicar(self.admin, n['id'], n['version'])

    def test_foto_de_otra_noticia_se_rechaza(self):
        a, b = self.borrador(), self.borrador(clave='otra-clave-1')
        f = servicios.guardar_foto(self.admin, b['id'], foto(), 'test')
        for cambio in ({'contenido': f['marca']}, {'portada_foto_id': f['id']}, {'fotos_galeria': [f['id']]}):
            with self.assertRaises(ErrorRedaccion):
                servicios.editar(self.admin, a['id'], a['version'], **cambio)

    def test_tag_desconocido_no_deja_borrador_a_medias(self):
        with self.assertRaisesMessage(ErrorRedaccion, 'no existen'):
            self.borrador(tags=['Inventado'])
        self.assertEqual(Noticia.objects.count(), 0)

    def test_las_existentes_y_las_del_panel_quedan_publicadas(self):
        Noticia.objects.create(titulo='Del panel', contenido='x', autor=self.admin, slug='del-panel')
        self.assertEqual(self.client.get('/api/noticias/').json()['count'], 1)


class FotoTests(Base):
    def test_valida_contenido_real(self):
        for formato in ('JPEG', 'PNG', 'WEBP'):
            validar_imagen(foto(formato))
        for malo in (b'<svg onload=x>', foto('GIF'), foto()[:200], b''):
            with self.assertRaises(ErrorRedaccion):
                validar_imagen(malo)

    def test_respeta_giro_del_celular(self):
        exif = Image.Exif()
        exif[0x0112] = 6
        n = self.borrador()
        f = servicios.guardar_foto(self.admin, n['id'], foto(exif=exif), 'test')
        with Image.open(FotoNoticia.objects.get(pk=f['id']).imagen) as img:
            self.assertEqual((img.format, img.size), ('WEBP', (40, 60)))

    def test_bloquea_direcciones_internas(self):
        for url in ('http://127.0.0.1/a.jpg', 'http://localhost/a.jpg', 'http://169.254.169.254/x', 'http://10.0.0.1/',
                    'http://[::1]/a.jpg', 'http://0.0.0.0/', 'http://2130706433/', 'http://example.com:8082/a',
                    'file:///etc/passwd', 'http://u:p@example.com/'):
            with self.assertRaises(ErrorRedaccion, msg=url):
                _abrir(url)

    def test_redireccion_a_interna_se_bloquea(self):
        class Respuesta:
            status, headers = 302, {'Location': 'http://127.0.0.1/secreto'}

            def close(self):
                pass
        real = _abrir
        with patch('redaccion.imagenes._abrir', side_effect=[Respuesta(), None]) as falso:
            falso.side_effect = lambda url: Respuesta() if 'inicio' in url else real(url)
            with self.assertRaisesMessage(ErrorRedaccion, 'no permitida'):
                descargar_imagen('https://inicio.example/a.jpg')

    def test_enlace_de_subida(self):
        n = self.borrador()
        ruta = urlsplit(servicios.pedir_enlace_fotos(self.admin, n['id'])['enlace']).path
        self.assertContains(self.client.get(ruta), 'Título de prueba')
        archivo = lambda datos: {'foto': SimpleUploadedFile('a.jpg', datos)}  # noqa: E731
        self.assertEqual(self.client.post(ruta, archivo(foto())).status_code, 201)
        self.assertEqual(self.client.post(ruta, archivo(b'no soy foto')).status_code, 400)
        with patch('redaccion.servicios.MAX_FOTOS', 1):
            self.assertEqual(self.client.post(ruta, archivo(foto())).status_code, 400)
        self.assertEqual(self.client.post('/subir-fotos/inventado/', archivo(foto())).status_code, 404)
        User.objects.update(is_staff=False)
        self.assertEqual(self.client.post(ruta, archivo(foto())).status_code, 404)
        User.objects.update(is_staff=True)
        EnlaceFotos.objects.update(expira=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.client.post(ruta, archivo(foto())).status_code, 404)

    def test_vista_previa(self):
        n = self.borrador()
        respuesta = self.client.get(urlsplit(n['vista_previa']).path)
        self.assertContains(respuesta, '<p>Uno</p>')
        self.assertIn('noindex', respuesta['X-Robots-Tag'])
        self.assertNotIn('script-src', respuesta['Content-Security-Policy'])
        self.assertEqual(self.client.get('/vista-previa/falso/').status_code, 404)


class AccesoTests(Base):
    def registrar(self, uris=(CALLBACK,), metodo='none'):
        return self.client.post('/oauth/register/', json.dumps({
            'client_name': 'Claude', 'redirect_uris': list(uris), 'token_endpoint_auth_method': metodo,
            'grant_types': ['authorization_code', 'refresh_token'], 'response_types': ['code'], 'scope': 'noticias',
        }), content_type='application/json')

    def test_redirecciones(self):
        for buena in (CALLBACK, 'http://localhost:3118/callback', 'http://127.0.0.1:5000/callback'):
            self.assertTrue(redireccion_permitida(buena), buena)
        for mala in ('https://malo.example/cb', CALLBACK + '/x', CALLBACK + '?a=1', 'http://localhost.malo.example/callback',
                     'http://localhost@malo.example/callback', 'https://claude.ai.malo.example/api/mcp/auth_callback'):
            self.assertFalse(redireccion_permitida(mala), mala)
            self.assertGreaterEqual(self.registrar([mala]).status_code, 400)

    def test_metadatos(self):
        recurso = self.client.get('/.well-known/oauth-protected-resource/mcp').json()
        self.assertEqual(recurso['resource'], settings.MCP_PUBLIC_URL)
        self.assertEqual(recurso['authorization_servers'], [settings.API_PUBLIC_URL])
        servidor = self.client.get('/.well-known/oauth-authorization-server').json()
        self.assertEqual(servidor['issuer'], settings.API_PUBLIC_URL)
        self.assertEqual(servidor['code_challenge_methods_supported'], ['S256'])
        self.assertIn('registration_endpoint', servidor)

    def autorizar(self, client_id, recurso=None):
        verificador = secrets.token_urlsafe(48)
        reto = base64.urlsafe_b64encode(hashlib.sha256(verificador.encode()).digest()).rstrip(b'=').decode()
        datos = {
            'response_type': 'code', 'client_id': client_id, 'redirect_uri': CALLBACK, 'scope': 'noticias',
            'state': 'abc', 'code_challenge': reto, 'code_challenge_method': 'S256',
            'resource': recurso or settings.MCP_PUBLIC_URL,
        }
        pagina = self.client.get('/oauth/authorize/', datos)
        if pagina.status_code != 200:
            return pagina, None
        return self.client.post('/oauth/authorize/', {**datos, 'allow': 'Authorize'}), verificador

    def test_flujo_completo_y_permisos_del_token(self):
        from .mcp_server import VerificadorTokens
        verificar = VerificadorTokens()._verificar
        client_id = self.registrar().json()['client_id']
        self.assertEqual(self.autorizar(client_id)[0].status_code, 302)  # sin sesión: al login
        lector = User.objects.create_user('lector', password='x')
        self.client.force_login(lector)
        self.assertEqual(self.autorizar(client_id)[0].status_code, 403)
        self.client.force_login(self.admin)

        def canjear(recurso=None):
            r, verificador = self.autorizar(client_id, recurso)
            codigo = parse_qs(urlsplit(r['Location']).query)['code'][0]
            datos = {'grant_type': 'authorization_code', 'code': codigo, 'redirect_uri': CALLBACK, 'client_id': client_id}
            self.assertGreaterEqual(self.client.post('/oauth/token/', {**datos, 'code_verifier': 'x' * 50}).status_code, 400)
            r, verificador = self.autorizar(client_id, recurso)
            datos['code'] = parse_qs(urlsplit(r['Location']).query)['code'][0]
            r = self.client.post('/oauth/token/', {**datos, 'code_verifier': verificador})
            self.assertEqual(r.status_code, 200, r.content)
            return r.json()

        tokens = canjear()
        with patch('redaccion.mcp_server.close_old_connections'):
            self.assertEqual(verificar(tokens['access_token']).subject, str(self.admin.pk))
            self.assertIsNone(verificar('inventado'))
            self.assertIsNone(verificar(canjear('https://otro.example/mcp')['access_token']))
            nuevo = self.client.post('/oauth/token/', {
                'grant_type': 'refresh_token', 'refresh_token': tokens['refresh_token'], 'client_id': client_id,
            }).json()
            self.assertNotEqual(nuevo['refresh_token'], tokens['refresh_token'])
            self.assertIsNotNone(verificar(nuevo['access_token']))
            User.objects.filter(pk=self.admin.pk).update(is_staff=False)
            self.assertIsNone(verificar(nuevo['access_token']))
            User.objects.filter(pk=self.admin.pk).update(is_staff=True)
            get_access_token_model().objects.update(expires=timezone.now() - timedelta(seconds=1))
            self.assertIsNone(verificar(nuevo['access_token']))
