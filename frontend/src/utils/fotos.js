// Recortes livianos que crea el backend (backend_django/noticias/fotos.py).
// Si cambian los anchos, van en los dos archivos.
const ANCHOS = { 45: [400, 640, 800], 11: [160, 320, 640], 43: [320, 640], w: [800] };
const FOTO = /^(https?:\/\/[^/]+)?\/media\/((?:noticias|eventos|entrevistas)\/[^?#]+\.(?:webp|jpe?g|png))$/i;

/**
 * `srcset` de una foto del sitio, o `undefined` si no tiene recortes.
 * En teléfono no se ofrece la original: un recorte de 800 px ya es el doble
 * del ancho de la pantalla. Más arriba sí, para pantallas grandes y nítidas.
 * Las formas sin recorte propio (portadas a todo el ancho) usan el vertical en
 * teléfono y la original en el resto.
 */
export function srcSetFoto(src, forma, telefono) {
  const partes = FOTO.exec(src ?? "");
  if (!partes) return undefined;
  const clave = ANCHOS[forma] ? forma : telefono ? "45" : null;
  if (!clave) return undefined;
  const [, origen = "", ruta] = partes;
  const lista = ANCHOS[clave].map((ancho) => `${origen}/media/_v/${clave}-${ancho}/${ruta}.webp ${ancho}w`);
  if (!telefono) lista.push(`${src} 1200w`);
  return lista.join(", ");
}
