import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone


def _hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


class EnlaceFotos(models.Model):
    """Enlace temporal para subir fotos a una noticia. Solo se guarda el hash."""

    DURACION = timedelta(hours=1)

    token_hash = models.CharField(max_length=64, unique=True, editable=False)
    noticia = models.ForeignKey('noticias.Noticia', on_delete=models.CASCADE, related_name='enlaces_fotos')
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    expira = models.DateTimeField()
    creado = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Enlace para subir fotos'
        verbose_name_plural = 'Enlaces para subir fotos'

    def __str__(self):
        return f'Enlace #{self.pk}'

    @classmethod
    def crear(cls, noticia, usuario):
        token = secrets.token_urlsafe(32)
        enlace = cls.objects.create(
            token_hash=_hash(token), noticia=noticia, usuario=usuario,
            expira=timezone.now() + cls.DURACION,
        )
        return enlace, token

    @classmethod
    def vigente(cls, token):
        return (
            cls.objects.select_related('noticia', 'usuario')
            .filter(
                token_hash=_hash(token), expira__gt=timezone.now(),
                usuario__is_active=True, usuario__is_staff=True,
            )
            .first()
        )


class ClaveCreacion(models.Model):
    """Evita que un reintento de la IA cree la misma noticia dos veces."""

    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    clave = models.CharField(max_length=100)
    noticia = models.ForeignKey('noticias.Noticia', on_delete=models.CASCADE)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['usuario', 'clave'], name='redaccion_clave_unica'),
        ]


class RegistroIA(models.Model):
    """Historial de lo que hizo cada administrador a través de la IA."""

    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    accion = models.CharField(max_length=40)
    noticia = models.ForeignKey('noticias.Noticia', on_delete=models.SET_NULL, null=True, blank=True)
    titulo = models.CharField(max_length=255, blank=True)
    detalle = models.JSONField(default=dict, blank=True)
    creado = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-creado', '-id']
        verbose_name = 'Registro de IA'
        verbose_name_plural = 'Registros de IA'

    def __str__(self):
        return f'{self.accion}: {self.titulo}'
