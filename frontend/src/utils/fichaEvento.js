const ENTIDADES = { "&nbsp;": " ", "&lt;": "<", "&gt;": ">", "&amp;": "&" };

const aTexto = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:nbsp|lt|gt|amp);/g, (entidad) => ENTIDADES[entidad])
    .replace(/\s+/g, " ")
    .trim();

/** Ubica un título con su lista justo debajo; devuelve los puntos y el resto del texto. */
function sacarLista(html, titulo) {
  const bloque = new RegExp(
    `<h[2-4]\\b[^>]*>(?:\\s|<[^/][^>]*>)*(?:${titulo}):?(?:\\s|</(?!h)[^>]*>)*</h[2-4]>\\s*<ul\\b[^>]*>((?:(?!<[uo]l\\b)[\\s\\S])*?)</ul>`,
    "i",
  );
  const encontrado = bloque.exec(html);
  if (!encontrado) return { puntos: [], resto: html };
  const puntos = [...encontrado[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map(([, punto]) => aTexto(punto));
  return { puntos: puntos.filter(Boolean), resto: html.replace(encontrado[0], "") };
}

/**
 * Separa la descripción de un evento en texto, line up y datos, para mostrarlos
 * con su propio diseño. Lo que no calza con esa forma se queda en el texto: nunca
 * se pierde contenido. Recibe HTML ya sanitizado (htmlSanitizer.js).
 */
export function separarFicha(html, artistas = "") {
  const cartel = sacarLista(html || "", "line[\\s-]?up");
  const info = sacarLista(cartel.resto, "informaci[oó]n");
  const lineup = cartel.puntos.length ? cartel.puntos : (artistas || "").split(",").map(aTexto).filter(Boolean);
  const datos = info.puntos.map((punto) => {
    const [, nombre = "", valor = punto] = /^([^:]{2,30}):\s*(.+)$/.exec(punto) ?? [];
    return { nombre, valor };
  });
  return { texto: info.resto.trim(), lineup: [...new Set(lineup)], datos };
}
