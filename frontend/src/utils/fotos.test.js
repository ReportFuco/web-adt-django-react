import { expect, test } from "vitest";
import { srcSetFoto } from "./fotos.js";

const SRC = "https://api.adictosaltechno.com/media/noticias/noticias/foto.jpg";

test("en teléfono ofrece solo recortes livianos", () => {
  const set = srcSetFoto(SRC, "45", true);
  expect(set).toMatch(/media\/_v\/45-800\/noticias\/noticias\/foto\.jpg\.webp 800w$/);
  expect(set).not.toContain("1200w");
});

test("en pantallas grandes suma la original", () => {
  expect(srcSetFoto(SRC, "11", false).endsWith(`${SRC} 1200w`)).toBe(true);
});

test("una portada ancha usa el recorte vertical solo en teléfono", () => {
  expect(srcSetFoto(SRC, "169", true)).toMatch(/45-800/);
  expect(srcSetFoto(SRC, "169", false)).toBeUndefined();
});

test("no toca fotos de otros sitios ni valores vacíos", () => {
  for (const src of [null, "", "/logo.png", "https://i.scdn.co/image/a.jpg", "/media/anuncios/a.webp"]) {
    expect(srcSetFoto(src, "45", true)).toBeUndefined();
  }
});
