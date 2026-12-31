const CLAVE = "adt-recarga-version";
const ESPERA_MS = 60 * 1000;

/**
 * Cada despliegue cambia el nombre de los archivos, así que una pestaña abierta
 * desde antes pide páginas que ya no existen. Recarga para tomar la versión
 * nueva, a lo más una vez por minuto para no quedar en un ciclo si el error es
 * otro. Devuelve true si va a recargar.
 */
export function recargarSiHayVersionNueva(ventana = window, ahora = Date.now()) {
  if (ventana.navigator.onLine === false) return false;
  try {
    if (ahora - Number(ventana.sessionStorage.getItem(CLAVE) || 0) < ESPERA_MS) return false;
    ventana.sessionStorage.setItem(CLAVE, String(ahora));
  } catch {
    return false; // Sin almacenamiento no hay cómo evitar el ciclo.
  }
  ventana.location.reload();
  return true;
}
