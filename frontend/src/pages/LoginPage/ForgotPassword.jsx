import { useState } from "react";
import axios from "axios";
import { Mail } from "lucide-react";
import { Link } from "react-router-dom";

import { API_BASE_URL } from "../../config/api";
import AuthLayout from "./AuthLayout";
import AuthField from "./AuthField";
import { BOTON_CUENTA, ENLACE_CUENTA } from "./estilos";
import { leerErrorCuenta } from "../../utils/erroresCuenta";
import Cta from "../../components/ui/Cta";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}password-reset/`, { email });
      setMessage({ type: "success", text: "Si ese correo tiene una cuenta, te llegará un enlace. Revisa también el spam." });
    } catch (error) {
      setMessage({ type: "error", text: leerErrorCuenta(error.response?.data).general });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Recupera tu clave"
      lead="Escribe el correo de tu cuenta y te mandamos un enlace para crear una contraseña nueva."
      aviso={message}
      footer={
        <Link to="/login" className={ENLACE_CUENTA}>
          Volver a iniciar sesión
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AuthField
          icon={Mail}
          type="email"
          label="Correo electrónico"
          name="email"
          autoComplete="email"
          enterKeyHint="send"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Cta type="submit" disabled={loading} className={BOTON_CUENTA}>
          {loading ? "Enviando…" : "Enviar enlace"}
        </Cta>
      </form>
    </AuthLayout>
  );
}
