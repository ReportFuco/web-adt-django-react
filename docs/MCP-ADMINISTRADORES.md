# Publicar noticias con Claude

## Conectar (una sola vez)

- **Claude (web, escritorio o celular):** Configuración → Conectores → Agregar conector personalizado,
  con la URL `https://api.adictosaltechno.com/mcp`.
- **Claude Code:** `claude mcp add --transport http adt https://api.adictosaltechno.com/mcp` y luego `/mcp`.

Se abre la página de acceso: entra con tu usuario del panel de administración y toca **Conectar**.
Solo funciona con cuentas staff activas.

## Usar

1. Pide la noticia: «Crea un borrador en Adictos al Techno con este texto…». Nadie más lo ve.
2. Pide el enlace para las fotos, ábrelo en el celular o PC y súbelas. Adjuntarlas en el chat no sirve.
   El enlace dura una hora. JPG, PNG o WEBP, 15 MB por foto y 20 por noticia.
3. Di dónde va cada foto, cuál es la portada y los créditos.
4. Revisa la vista previa (dura 24 horas) y di «publícala».

Claude puede despublicar, pero no borrar: eso se hace en el panel. Editar una noticia publicada cambia la
página de inmediato. Todo queda en el panel, en «Registros de IA», con el contenido anterior de cada edición.

## Operación técnica

- Código: `backend_django/redaccion/`. Servicio: `adt-mcp.service` (uvicorn en `127.0.0.1:8010`), publicado por
  nginx en `location = /mcp`. OAuth lo atiende Django (gunicorn).
- **Al desplegar cambios de backend, reinicia los dos:** `systemctl restart gunicorn adt-mcp`.
- Registros: `journalctl -u adt-mcp`. Apagar solo el MCP: `systemctl disable --now adt-mcp`.
- Quitar el acceso a alguien: desmarcar «staff» o «activo» en su usuario; rige desde la siguiente llamada.
- Las noticias creadas por la API o el panel siguen naciendo publicadas; por MCP nacen como borrador.
- El sitemap se genera al compilar el frontend, así que una noticia nueva entra en la siguiente compilación.
