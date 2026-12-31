import { expect, test } from "vitest";
import { separarFicha } from "./fichaEvento.js";

test("separa line up, datos y texto", () => {
  const ficha = separarFicha(
    "<p>Hola.</p><h3>Line up</h3><ul><li>Anyma</li><li>Xzyko B2B Ibarra</li></ul>" +
      "<h3>Información</h3><ul><li><strong>Horario:</strong> desde las 19:00</li><li>Solo mayores</li></ul>",
  );
  expect(ficha.lineup).toEqual(["Anyma", "Xzyko B2B Ibarra"]);
  expect(ficha.datos).toEqual([
    { nombre: "Horario", valor: "desde las 19:00" },
    { nombre: "", valor: "Solo mayores" },
  ]);
  expect(ficha.texto).toBe("<p>Hola.</p>");
});

test("si no tiene esa forma, no pierde nada", () => {
  const html = "<h3>Line up</h3><p>Por anunciar</p><p>Texto</p>";
  expect(separarFicha(html)).toEqual({ texto: html, lineup: [], datos: [] });
});

test("sin lista en el texto usa los artistas del evento", () => {
  expect(separarFicha("<p>Hola</p>", "Kobosil, , I Hate Models").lineup).toEqual(["Kobosil", "I Hate Models"]);
});

test("lee títulos con formato y caracteres especiales", () => {
  const ficha = separarFicha('<h3 class="x"><strong>Line up</strong></h3>\n<ul><li>Above &amp; Beyond</li></ul>');
  expect(ficha).toEqual({ texto: "", lineup: ["Above & Beyond"], datos: [] });
});
