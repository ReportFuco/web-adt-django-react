import { describe, expect, it, vi } from "vitest";
import { recargarSiHayVersionNueva } from "./recargarVersion";

const crearVentana = (onLine = true) => {
  const datos = new Map();
  return {
    navigator: { onLine },
    location: { reload: vi.fn() },
    sessionStorage: { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) },
  };
};

describe("recarga por versión nueva", () => {
  it("recarga una vez y no entra en un ciclo", () => {
    const ventana = crearVentana();
    expect(recargarSiHayVersionNueva(ventana, 1_000_000)).toBe(true);
    expect(recargarSiHayVersionNueva(ventana, 1_005_000)).toBe(false);
    expect(ventana.location.reload).toHaveBeenCalledTimes(1);
    expect(recargarSiHayVersionNueva(ventana, 1_100_000)).toBe(true);
  });

  it("no recarga sin conexión", () => {
    const ventana = crearVentana(false);
    expect(recargarSiHayVersionNueva(ventana, 1_000_000)).toBe(false);
    expect(ventana.location.reload).not.toHaveBeenCalled();
  });
});
