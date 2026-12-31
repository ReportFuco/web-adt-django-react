from django.contrib.auth.models import User
from django.db import models
from django.db.models.functions import Now
from django.utils import timezone
from .mixins import ImagenOptimizadaMixin


class Tag(models.Model):
    nombre = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.nombre

class NoticiaQuerySet(models.QuerySet):
    def publicadas(self):
        return self.filter(estado=Noticia.PUBLICADA)


class Noticia(ImagenOptimizadaMixin, models.Model):
    BORRADOR = 'borrador'
    PUBLICADA = 'publicada'
    DESPUBLICADA = 'despublicada'
    ESTADO_CHOICES = [
        (BORRADOR, 'Borrador'),
        (PUBLICADA, 'Publicada'),
        (DESPUBLICADA, 'Despublicada'),
    ]

    titulo = models.CharField(max_length=255)
    contenido = models.TextField()
    imagen = models.ImageField(upload_to='noticias/', blank=True, null=True)
    fecha_publicacion = models.DateTimeField(auto_now_add=True)
    autor = models.ForeignKey(User, on_delete=models.CASCADE)
    tags = models.ManyToManyField(Tag, blank=True)
    destacado = models.BooleanField(default=False)
    slug = models.SlugField(max_length=200, unique=True, blank=True, null=True)
    fuente = models.CharField(max_length=255, blank=True, null=True)
    vistas = models.IntegerField(default=0)
    likes = models.PositiveIntegerField(default=0)
    comentarios_habilitados = models.BooleanField(default=True)
    estado = models.CharField(
        max_length=12, choices=ESTADO_CHOICES, default=PUBLICADA, db_default=PUBLICADA, db_index=True,
        help_text='Solo las publicadas se ven en la página.',
    )
    actualizada_en = models.DateTimeField(auto_now=True, db_default=Now())

    objects = NoticiaQuerySet.as_manager()

    def __str__(self):
        return self.titulo
    
class Comentario(models.Model):
    noticia = models.ForeignKey("noticia", on_delete=models.CASCADE, related_name="comentarios")
    autor = models.ForeignKey(User, on_delete=models.CASCADE)
    contenido = models.TextField(max_length=255)
    fecha_publicado = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.contenido

class Evento(ImagenOptimizadaMixin, models.Model):
    PROGRAMADO = 'programado'
    SITUACION_CHOICES = [
        (PROGRAMADO, 'Programado'),
        ('cancelado', 'Cancelado'),
        ('aplazado', 'Aplazado sin fecha nueva'),
        ('reprogramado', 'Reprogramado'),
    ]

    nombre = models.CharField(max_length=255)
    descripcion = models.TextField()
    slug = models.SlugField(max_length=200, unique=True, blank=True, null=True)
    destacado = models.BooleanField(default=False)
    website = models.CharField(max_length=255, blank=True, null=True)
    lugar = models.CharField(max_length=255)
    imagen = models.ImageField(upload_to='eventos/', blank=True, null=True)
    direccion = models.CharField(max_length=100, null=True)
    ciudad = models.CharField(max_length=80, blank=True, default='', db_default='', help_text='Ej. "Santiago".')
    pais = models.CharField(
        'país', max_length=2, blank=True, default='', db_default='',
        help_text='Código de dos letras: CL, AR, ES…',
    )
    organizacion = models.CharField(max_length=50, null=True)
    artistas = models.CharField(
        max_length=500, blank=True, default='', db_default='', help_text='Nombres separados por coma.',
    )
    situacion = models.CharField(
        'situación', max_length=12, choices=SITUACION_CHOICES, default=PROGRAMADO, db_default=PROGRAMADO,
        help_text='Si se cancela o cambia de fecha, márcalo aquí en vez de borrar el evento.',
    )
    tags = models.ManyToManyField(Tag, blank=True)
    vistas = models.PositiveIntegerField(default=0)

    def __str__(self):
        return self.nombre

    @property
    def fecha_hora(self):
        hoy = timezone.localdate()
        proxima_fecha = self.fechas.filter(fecha__gte=hoy).order_by('fecha', 'id').first()
        if proxima_fecha:
            return proxima_fecha.fecha
        ultima_fecha = self.fechas.order_by('-fecha', '-id').first()
        return ultima_fecha.fecha if ultima_fecha else None


class FechaEvento(models.Model):
    evento = models.ForeignKey(Evento, on_delete=models.CASCADE, related_name='fechas')
    fecha = models.DateField()
    hora = models.TimeField(blank=True, null=True, help_text='Hora de inicio, en la hora local del evento.')

    class Meta:
        ordering = ['fecha', 'id']
        verbose_name = 'Fecha de evento'
        verbose_name_plural = 'Fechas de eventos'

    def __str__(self):
        return f"{self.evento.nombre} - {self.fecha}"

class Anuncio(ImagenOptimizadaMixin, models.Model):
    UBICACION_CHOICES = [
        ('home_between_news_events', 'Home entre Noticias y Eventos'),
        ('home_between_events_interviews', 'Home entre Eventos y Entrevistas'),
        ('home_after_interviews', 'Home después de Entrevistas'),
        ('listado_noticias', 'Listado de Noticias'),
        ('listado_eventos', 'Listado de Eventos'),
        ('listado_entrevistas', 'Listado de Entrevistas'),
        ('detalle_noticia', 'Detalle de Noticia'),
        ('detalle_evento', 'Detalle de Evento'),
        ('detalle_entrevista', 'Detalle de Entrevista'),
    ]

    titulo = models.CharField(max_length=255)
    contenido = models.TextField()
    imagen = models.ImageField(upload_to='anuncios/', blank=True, null=True)
    slug = models.SlugField(max_length=200, unique=True, blank=True, null=True)
    enlace = models.URLField(blank=True, null=True)
    activo = models.BooleanField(default=True)
    ubicacion = models.CharField(max_length=64, choices=UBICACION_CHOICES, default='home_between_news_events')
    orden = models.PositiveIntegerField(default=0)
    cta_text = models.CharField(max_length=80, blank=True, null=True)
    fecha_inicio = models.DateTimeField(blank=True, null=True)
    fecha_fin = models.DateTimeField(blank=True, null=True)
    clicks = models.PositiveIntegerField(default=0)

    def __str__(self):
        return self.titulo
    
class Entrevista(ImagenOptimizadaMixin, models.Model):
    artista = models.CharField(max_length=255)
    instagram = models.CharField(max_length=255, blank=True, null=True)
    fecha_publicacion = models.DateField(auto_now_add=True)
    contenido = models.TextField()
    imagen_portada = models.ImageField(upload_to='entrevistas/', blank=True, null=True)
    slug = models.SlugField(max_length=200, unique=True, blank=True, null=True)
    url = models.URLField(blank=True, null=True)
    periodista = models.CharField(max_length=255)
    tags = models.ManyToManyField('Tag', blank=True)
    destacado = models.BooleanField(default=False)
    vistas = models.PositiveIntegerField(default=0)
    rol_entrevistado = models.CharField(
        max_length=150, blank=True, null=True,
        help_text='Rol o cargo del entrevistado (ej. "DJ y productor").',
    )
    cita_destacada = models.TextField(
        blank=True, null=True,
        help_text='Cita corta para tarjetas/portadas. No se deriva del contenido.',
    )
    credito_foto_portada = models.CharField(
        max_length=255, blank=True, null=True,
        help_text='Crédito fotográfico de imagen_portada (ej. "Foto: Juan Pérez").',
    )

    def __str__(self):
        return f"Entrevista con {self.artista} - {self.fecha_publicacion}"
    
class FotoNoticia(ImagenOptimizadaMixin, models.Model):
    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='fotos')
    imagen = models.ImageField(upload_to='noticias/galeria/')
    titulo = models.CharField(max_length=255, blank=True, null=True)
    descripcion = models.TextField(blank=True, null=True)
    credito = models.CharField(
        max_length=255, blank=True, null=True,
        help_text='Crédito fotográfico (ej. "Foto: Juan Pérez").',
    )
    orden = models.PositiveIntegerField(default=0)
    destacada = models.BooleanField(default=False)
    creada_en = models.DateTimeField(auto_now_add=True)
    en_contenido = models.BooleanField(default=False, db_default=False, editable=False)
    mostrar_en_galeria = models.BooleanField(
        default=True, db_default=True, help_text='Mostrar en la galería al final de la noticia.',
    )

    class Meta:
        ordering = ['orden', 'id']
        verbose_name = 'Foto de noticia'
        verbose_name_plural = 'Fotos de noticias'

    def __str__(self):
        return self.titulo or f"Foto noticia #{self.pk}"


class FotoEvento(ImagenOptimizadaMixin, models.Model):
    evento = models.ForeignKey(Evento, on_delete=models.CASCADE, related_name='fotos')
    imagen = models.ImageField(upload_to='eventos/galeria/')
    titulo = models.CharField(max_length=255, blank=True, null=True)
    descripcion = models.TextField(blank=True, null=True)
    credito = models.CharField(
        max_length=255, blank=True, null=True,
        help_text='Crédito fotográfico (ej. "Foto: Juan Pérez").',
    )
    orden = models.PositiveIntegerField(default=0)
    destacada = models.BooleanField(default=False)
    creada_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['orden', 'id']
        verbose_name = 'Foto de evento'
        verbose_name_plural = 'Fotos de eventos'

    def __str__(self):
        return self.titulo or f"Foto evento #{self.pk}"


class FotoEntrevista(ImagenOptimizadaMixin, models.Model):
    entrevista = models.ForeignKey(Entrevista, on_delete=models.CASCADE, related_name='fotos')
    imagen = models.ImageField(upload_to='entrevistas/galeria/')
    titulo = models.CharField(max_length=255, blank=True, null=True)
    descripcion = models.TextField(blank=True, null=True)
    credito = models.CharField(
        max_length=255, blank=True, null=True,
        help_text='Crédito fotográfico (ej. "Foto: Juan Pérez").',
    )
    orden = models.PositiveIntegerField(default=0)
    destacada = models.BooleanField(default=False)
    creada_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['orden', 'id']
        verbose_name = 'Foto de entrevista'
        verbose_name_plural = 'Fotos de entrevistas'

    def __str__(self):
        return self.titulo or f"Foto entrevista #{self.pk}"


class FranjaSuperior(models.Model):
    contenido = models.CharField(max_length=500)
    url = models.URLField(blank=True, null=True)
    vistas = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"Haz click aca para modificar la Franja"

class RedSocial(models.Model):
    RED_CHOICES = [
        ('instagram', 'Instagram'),
        ('whatsapp', 'Comunidad de WhatsApp'),
        ('spotify', 'Spotify'),
        ('tiktok', 'TikTok'),
    ]

    red = models.CharField(max_length=20, choices=RED_CHOICES, unique=True)
    label = models.CharField(
        max_length=100,
        help_text='Texto visible del link (ej. "Comunidad de WhatsApp").',
    )
    url = models.URLField()
    contador = models.PositiveIntegerField(
        blank=True, null=True,
        help_text='Seguidores/miembros a mostrar en el panel de Comunidad. Vacío = no se muestra la cifra.',
    )
    activo = models.BooleanField(default=True)
    orden = models.PositiveIntegerField(default=0)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['orden', 'id']
        verbose_name = 'Red social'
        verbose_name_plural = 'Redes sociales'

    def __str__(self):
        return self.get_red_display()


class Contacto(models.Model):
    nombre_contacto = models.CharField(max_length=50, null=False)
    apellido_contacto = models.CharField(max_length=50)
    email = models.EmailField(max_length=100, null=False)
    telefono = models.CharField(max_length=11, null=True, blank=True)
    fecha = models.DateField(auto_now_add=True)
