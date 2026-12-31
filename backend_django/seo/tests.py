import json
import re
import tempfile
from datetime import date, time, timedelta
from pathlib import Path

from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone

from noticias.models import Entrevista, Evento, FechaEvento, Noticia

from . import paginas

INDEX = Path(tempfile.mkdtemp(prefix='adt-seo-')) / 'index.html'
INDEX.write_text(
    '<!DOCTYPE html>\n<html lang="es"><head><meta charset="UTF-8" />\n'
    '<title>Portada genérica</title>\n<meta\n  name="description"\n  content="genérica" />\n'
    '<meta name="robots" content="index, follow" /><meta name="theme-color" content="#0a0a0a" />\n'
    '<link rel="canonical" href="https://adictosaltechno.com/" /><link rel="manifest" href="/m" />\n'
    '<meta property="og:title" content="genérica" /><meta name="twitter:title" content="genérica" />\n'
    '</head><body><div id="root"></div><script src="/assets/a.js"></script></body></html>', encoding='utf-8',
)


@override_settings(FRONTEND_INDEX=INDEX, SECURE_SSL_REDIRECT=False)
class SeoTests(TestCase):
    def setUp(self):
        cache.clear()
        self.autor = User.objects.create_user('jere', first_name='Jeremy', last_name='Prueba')
        self.noticia = Noticia.objects.create(
            titulo='Título "raro" & <b>', contenido='<p>Hola &amp; chao</p><script>malo()</script>', autor=self.autor,
            slug='titulo-raro',
        )
        self.evento = Evento.objects.create(
            nombre='Fiesta', descripcion='<p>Techno</p>', slug='fiesta', lugar='Basel', direccion='Calle 1',
            ciudad='Santiago', pais='CL', artistas='Uno, Dos', website='https://entradas.example/x',
        )
        FechaEvento.objects.create(evento=self.evento, fecha=date(2027, 1, 16), hora=time(23, 0))
        FechaEvento.objects.create(evento=self.evento, fecha=date(2027, 1, 17))
        self.entrevista = Entrevista.objects.create(
            artista='Zikuta', contenido='<p>Charla</p>', slug='zikuta', periodista='Adictos al techno',
        )

    def ver(self, ruta, host='adictosaltechno.com'):
        return self.client.get(f'/_web{ruta}', headers={'host': host})

    def datos(self, respuesta):
        return json.loads(re.search(r'ld\+json">(.*?)</script>', respuesta.content.decode(), re.S).group(1))

    def test_noticia_trae_sus_datos_y_su_texto(self):
        r = self.ver(f'/noticias/{self.noticia.pk}/titulo-raro')
        html = r.content.decode()
        self.assertEqual(r.status_code, 200)
        self.assertNotIn('genérica', html)
        for etiqueta in ('<title>', 'rel="canonical"', 'name="description"', 'property="og:title"', '<h1>'):
            self.assertEqual(html.count(etiqueta), 1, etiqueta)
        self.assertIn(f'href="https://adictosaltechno.com/noticias/{self.noticia.pk}/titulo-raro"', html)
        self.assertIn('Título &quot;raro&quot; &amp; &lt;b&gt;', html)
        self.assertIn('<p>Hola &amp; chao</p>', html)
        self.assertNotIn('malo()', html)
        self.assertIn('theme-color', html)
        self.assertIn('/assets/a.js', html)
        articulo = self.datos(r)[0]
        self.assertEqual(articulo['headline'], self.noticia.titulo)
        self.assertEqual(articulo['author'][0]['name'], 'Jeremy Prueba')
        self.assertEqual(r['Referrer-Policy'], 'strict-origin-when-cross-origin')

    def test_datos_estructurados_no_pueden_cerrar_el_script(self):
        Noticia.objects.filter(pk=self.noticia.pk).update(titulo='</script><script>alert(1)</script>')
        r = self.ver(f'/noticias/{self.noticia.pk}/titulo-raro')
        self.assertNotIn('<script>alert(1)', r.content.decode())
        self.assertEqual(self.datos(r)[0]['headline'], '</script><script>alert(1)</script>')

    def test_direcciones_equivocadas_van_a_la_correcta(self):
        buena = f'https://adictosaltechno.com/noticias/{self.noticia.pk}/titulo-raro'
        for mala in (f'/noticias/{self.noticia.pk}/otro', '/noticias/999/titulo-raro', f'/noticias/{self.noticia.pk}',
                     f'/noticias/{self.noticia.pk}/titulo-raro/'):
            r = self.ver(mala)
            self.assertEqual((r.status_code, r['Location']), (301, buena), mala)
        self.assertEqual(self.ver('/noticias/999/titulo-raro?utm_source=ig')['Location'], f'{buena}?utm_source=ig')
        self.assertEqual(self.ver('/noticias/')['Location'], 'https://adictosaltechno.com/noticias')

    def test_no_existe(self):
        for ruta in ('/nada', '/noticias/999/nada', '/noticias/99999999999999999999/x', '/noticias/²/x',
                     '/entrevistas/nada', '/eventos/1/2/3', '//malo.example/'):
            r = self.ver(ruta)
            self.assertEqual(r.status_code, 404, ruta)
            self.assertIn('noindex', r['X-Robots-Tag'])
            self.assertNotIn('rel="canonical"', r.content.decode())

    def test_borradores_ocultos(self):
        for estado in (Noticia.BORRADOR, Noticia.DESPUBLICADA):
            Noticia.objects.filter(pk=self.noticia.pk).update(estado=estado)
            self.assertEqual(self.ver(f'/noticias/{self.noticia.pk}/titulo-raro').status_code, 404)
            for ruta in ('/', '/noticias', '/sitemap.xml'):
                self.assertNotIn('titulo-raro', self.ver(ruta).content.decode(), ruta)

    def test_evento(self):
        r = self.ver(f'/eventos/{self.evento.pk}/fiesta')
        evento = self.datos(r)[0]
        self.assertEqual(evento['startDate'], '2027-01-16T23:00:00-03:00')
        self.assertEqual(evento['endDate'], '2027-01-17')
        self.assertEqual(evento['location']['address']['addressLocality'], 'Santiago')
        self.assertEqual([a['name'] for a in evento['performer']], ['Uno', 'Dos'])
        self.assertTrue(evento['eventStatus'].endswith('EventScheduled'))
        Evento.objects.filter(pk=self.evento.pk).update(situacion='cancelado')
        r = self.ver(f'/eventos/{self.evento.pk}/fiesta')
        self.assertTrue(self.datos(r)[0]['eventStatus'].endswith('EventCancelled'))
        self.assertIn('<p>Cancelado</p>', r.content.decode())

    def test_evento_sin_lugar_confirmado_no_se_declara(self):
        Evento.objects.filter(pk=self.evento.pk).update(lugar='Por confirmar.', direccion=None)
        tipos = [d['@type'] for d in self.datos(self.ver(f'/eventos/{self.evento.pk}/fiesta'))]
        self.assertEqual(tipos, ['BreadcrumbList'])

    def test_entrevista_y_api_usan_los_mismos_datos(self):
        r = self.ver('/entrevistas/zikuta')
        self.assertEqual(self.datos(r)[0]['author'][0]['@type'], 'Organization')
        for ruta, seo in (
            ('noticias/titulo-raro', paginas.seo_noticia(self.noticia)),
            ('eventos/fiesta', paginas.seo_evento(self.evento)),
            ('entrevistas/zikuta', paginas.seo_entrevista(self.entrevista)),
        ):
            api = self.client.get(f'/api/{ruta}/').json()['seo']
            self.assertEqual(api['canonical'], seo['canonical'])
            self.assertEqual(api['schema'][0]['@type'], seo['schema'][0]['@type'])
        self.assertNotIn('seo', self.client.get('/api/noticias/').json()['results'][0])

    def test_fijas_y_privadas(self):
        for ruta in paginas.FIJAS:
            r = self.ver(f'/{ruta}')
            self.assertEqual(r.status_code, 200, ruta)
            self.assertIn(f'rel="canonical" href="https://adictosaltechno.com/{ruta}"', r.content.decode())
        self.assertIn('titulo-raro', self.ver('/').content.decode())
        for ruta in ('/login', '/register', '/buscar?q=x', '/reset-password/a/b'):
            r = self.ver(ruta)
            self.assertEqual((r.status_code, r['X-Robots-Tag']), (200, 'noindex'), ruta)

    def test_mapa_del_sitio(self):
        ayer = timezone.now() - timedelta(days=1)
        Noticia.objects.filter(pk=self.noticia.pk).update(fecha_publicacion=ayer, actualizada_en=ayer)
        r = self.ver('/sitemap.xml')
        xml = r.content.decode()
        self.assertTrue(r['Content-Type'].startswith('application/xml'))
        self.assertIn(f'/noticias/{self.noticia.pk}/titulo-raro</loc><lastmod>{ayer.isoformat()}', xml)
        self.assertIn('/eventos/', xml)
        self.assertIn('/entrevistas/zikuta', xml)
        self.assertNotIn('/login', xml)

    def test_no_responde_en_el_dominio_de_la_api(self):
        self.assertEqual(self.ver('/noticias', host='api.adictosaltechno.com').status_code, 404)
        self.assertEqual(self.ver('/sitemap.xml', host='api.adictosaltechno.com').status_code, 404)

    def test_extracto(self):
        self.assertEqual(paginas.extracto('<p>Uno</p><p>Dos&nbsp;tres</p>'), 'Uno Dos tres')
        largo = paginas.extracto('<p>' + 'palabra ' * 60 + '</p>')
        self.assertLessEqual(len(largo), 160)
        self.assertTrue(largo.endswith('palabra…'))
