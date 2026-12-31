// Django responde en inglés (LANGUAGE_CODE = "en-us"). Lo que no esté aquí se muestra tal cual.
const TRADUCCIONES = [
  [/token inválido/i, "El enlace venció o ya se usó. Pide uno nuevo desde «Olvidé mi contraseña»."],
  [/credenciales inválidas/i, "El usuario o la contraseña no coinciden. Revísalos e intenta de nuevo."],
  [/username already exists/i, "Ese nombre de usuario ya está ocupado."],
  [/too similar to/i, "La contraseña se parece mucho a tus datos."],
  [/too short/i, "La contraseña debe tener al menos 8 caracteres."],
  [/too common/i, "Esa contraseña es muy común. Elige otra."],
  [/entirely numeric/i, "La contraseña no puede ser solo números."],
  [/valid email/i, "Revisa el correo, por ejemplo nombre@correo.cl"],
  [/throttled/i, "Demasiados intentos. Espera un momento y prueba de nuevo."],
];

const traducir = (mensaje) => TRADUCCIONES.find(([patron]) => patron.test(mensaje))?.[1] ?? mensaje;

const texto = (valor) =>
  (Array.isArray(valor) ? valor : [valor])
    .filter((mensaje) => typeof mensaje === "string" && mensaje)
    .map(traducir)
    .join(" ");

/**
 * Ordena la respuesta de error de la API de cuentas: `campos` va bajo cada
 * campo del formulario y `general` arriba. Django usa `non_field_errors`,
 * `detail` (límite de intentos) o `error` según la vista.
 */
export function leerErrorCuenta(data, campos = [], porDefecto = "No pudimos completar la solicitud. Intenta de nuevo.") {
  const resultado = { campos: {}, general: "" };
  if (!data || typeof data !== "object") return { ...resultado, general: porDefecto };

  for (const campo of campos) {
    const mensaje = texto(data[campo]);
    if (mensaje) resultado.campos[campo] = mensaje;
  }
  resultado.general = texto(data.non_field_errors) || texto(data.detail) || texto(data.error);
  if (!resultado.general && !Object.keys(resultado.campos).length) resultado.general = porDefecto;
  return resultado;
}
