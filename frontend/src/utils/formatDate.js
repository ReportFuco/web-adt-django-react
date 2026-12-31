import { getLocalDate } from "./eventDates";

/** Fecha corta uppercase para meta-rows editoriales (ej. "17 JUL 2026"). */
export function formatShortDate(dateString) {
  if (!dateString) return "";
  // Una fecha sin hora ("2026-08-18") es ese día en cualquier zona horaria.
  const date = getLocalDate(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date
    .toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
    .replace(/\./g, "")
    .toUpperCase();
}
