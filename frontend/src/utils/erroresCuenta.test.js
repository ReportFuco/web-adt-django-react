import { describe, expect, it } from "vitest";
import { leerErrorCuenta } from "./erroresCuenta";

describe("leerErrorCuenta", () => {
  it("explica las credenciales inválidas", () => {
    expect(leerErrorCuenta({ non_field_errors: ["Credenciales inválidas."] }).general).toMatch(/no coinciden/);
  });

  it("deja cada error en su campo", () => {
    const { campos, general } = leerErrorCuenta({ email: ["Este correo ya está en uso."] }, ["username", "email"]);
    expect(campos).toEqual({ email: "Este correo ya está en uso." });
    expect(general).toBe("");
  });

  it("muestra el límite de intentos", () => {
    expect(leerErrorCuenta({ detail: "Request was throttled. Expected available in 30 seconds." }).general).toMatch(/Demasiados intentos/);
  });

  it("traduce los avisos de Django", () => {
    const { campos } = leerErrorCuenta({ password: ["This password is too common.", "This password is entirely numeric."] }, ["password"]);
    expect(campos.password).toBe("Esa contraseña es muy común. Elige otra. La contraseña no puede ser solo números.");
  });

  it("nunca queda en silencio", () => {
    for (const data of [undefined, "<html>", {}, { otro: ["x"] }]) {
      expect(leerErrorCuenta(data, ["email"]).general).toMatch(/Intenta de nuevo/);
    }
  });
});
