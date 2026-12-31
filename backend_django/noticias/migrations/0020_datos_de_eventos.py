from django.db import migrations, models
from django.db.models import Count, F


def fechas_de_edicion_reales(apps, schema_editor):
    """La 0019 dejó a todas las noticias la misma fecha de edición: la de la migración."""
    Noticia = apps.get_model('noticias', 'Noticia')
    repetidas = (
        Noticia.objects.order_by().values('actualizada_en').annotate(n=Count('id'))
        .filter(n__gt=1).values_list('actualizada_en', flat=True)
    )
    Noticia.objects.filter(actualizada_en__in=list(repetidas)).update(actualizada_en=F('fecha_publicacion'))


class Migration(migrations.Migration):

    dependencies = [('noticias', '0019_estado_y_fotos_en_texto')]

    operations = [
        migrations.AddField('evento', 'ciudad', models.CharField(
            blank=True, db_default='', default='', help_text='Ej. "Santiago".', max_length=80)),
        migrations.AddField('evento', 'pais', models.CharField(
            blank=True, db_default='', default='', help_text='Código de dos letras: CL, AR, ES…', max_length=2,
            verbose_name='país')),
        migrations.AddField('evento', 'artistas', models.CharField(
            blank=True, db_default='', default='', help_text='Nombres separados por coma.', max_length=500)),
        migrations.AddField('evento', 'situacion', models.CharField(
            choices=[('programado', 'Programado'), ('cancelado', 'Cancelado'),
                     ('aplazado', 'Aplazado sin fecha nueva'), ('reprogramado', 'Reprogramado')],
            db_default='programado', default='programado',
            help_text='Si se cancela o cambia de fecha, márcalo aquí en vez de borrar el evento.', max_length=12,
            verbose_name='situación')),
        migrations.AddField('fechaevento', 'hora', models.TimeField(
            blank=True, help_text='Hora de inicio, en la hora local del evento.', null=True)),
        migrations.RunPython(fechas_de_edicion_reales, migrations.RunPython.noop),
    ]
