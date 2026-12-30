from django.conf import settings
import requests
from PIL import Image, ImageOps
from io import BytesIO
from django.core.files.base import ContentFile
from pathlib import Path
import logging

logger = logging.getLogger(__name__)


def enviar_whatsapp_contacto(nombre, email, mensaje):
    """
    Envía un mensaje de WhatsApp usando Evolution API con los datos del contacto.
    """
    evolution_api_url = getattr(settings, "EVOLUTION_API_URL", "")
    evolution_api_token = getattr(settings, "EVOLUTION_API_TOKEN", "")
    admin_number = getattr(settings, "ADMIN_NUMBER", "")
    timeout = getattr(settings, "CONTACT_NOTIFICATION_TIMEOUT", 5)
    if not all((evolution_api_url, evolution_api_token, admin_number)):
        logger.warning("Notificación de contacto omitida: Evolution API no configurada")
        return False

    texto = f"📩 Nuevo contacto:\nNombre: {nombre}\nEmail: {email}\nMensaje: {mensaje}"
    headers = {
        "Content-Type": "application/json",
        "apikey": evolution_api_token
    }
    payload = {
        "number": admin_number,
        "text": texto,
        "delay":1200
    }
    try:
        r = requests.post(evolution_api_url, json=payload, headers=headers, timeout=timeout)
        r.raise_for_status()
        return True
    except requests.exceptions.RequestException as e:
        logger.warning("Error enviando mensaje a Evolution API: %s", e)
        return False


def optimizar_imagen(imagen_field, max_size=(1200, 1200), calidad=80, formato='WEBP'):
    if not imagen_field:
        print("Campo de imagen vacío")
        return None
        
    if not hasattr(imagen_field, 'file'):
        print("El campo no tiene atributo file")
        return None

    try:
        img = Image.open(imagen_field)
    except Exception as e:
        print(f"Error abriendo imagen para optimizar: {e}")
        return None

    try:
        # Las fotos de celular guardan el giro aparte; sin esto quedan acostadas.
        img = ImageOps.exif_transpose(img).convert('RGB')
        img.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        temp = BytesIO()
        img.save(temp, format=formato, quality=calidad, optimize=True)
        temp.seek(0)

        nombre_original = Path(imagen_field.name).name
        if '.' in nombre_original:
            nombre_original = nombre_original.rsplit('.', 1)[0]
        nuevo_nombre = f"{nombre_original}.{formato.lower()}"

        return ContentFile(temp.read()), nuevo_nombre
        
    except Exception as e:
        print(f"Error procesando imagen: {e}")
        return None
