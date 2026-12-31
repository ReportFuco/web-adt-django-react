// Etiquetas que no dicen de qué trata el contenido.
const GENERICAS = new Set(["noticias", "entrevistas", "adictos al techno"]);

/** Etiquetas usadas en una lista de contenidos, de la más a la menos repetida. */
export function contarTemas(items) {
  const totales = new Map();
  for (const { tags } of items) {
    for (const { nombre } of tags ?? []) {
      if (!GENERICAS.has(nombre.toLowerCase())) totales.set(nombre, (totales.get(nombre) ?? 0) + 1);
    }
  }
  return [...totales].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total);
}
