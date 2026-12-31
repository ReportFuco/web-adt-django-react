import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Lock } from "lucide-react";

import { API_BASE_URL } from "../../config/api";
import AuthLayout from "./AuthLayout";
import AuthField from "./AuthField";
import { BOTON_CUENTA, ENLACE_CUENTA } from "./estilos";
import { leerErrorCuenta } from "../../utils/erroresCuenta";
import Cta from "../../components/ui/Cta";

export default function ResetPassword() {
  const { uidb64, token } = useParams();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}password-reset-confirm/${uidb64}/${token}/`, { password });
      setMessage({ type: "success", text: "Contraseña cambiada. Te llevamos a iniciar sesión…" });
      setTimeout(() => navigate("/login"), 3000);
    } catch (error) {
      const { campos, general } = leerErrorCuenta(error.response?.data, ["password"]);
      setMessage({ type: "error", text: campos.password || general });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Clave nueva"
      aviso={message}
      footer={
        <Link to="/login" className={ENLACE_CUENTA}>
          Volver a iniciar sesión
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AuthField
          icon={Lock}
          type="password"
          label="Contraseña nueva"
          name="password"
          autoComplete="new-password"
          enterKeyHint="done"
          ayuda="Mínimo 8 caracteres, no solo números."
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Cta type="submit" disabled={loading} className={BOTON_CUENTA}>
          {loading ? "Cambiando…" : "Cambiar contraseña"}
        </Cta>
      </form>
    </AuthLayout>
  );
}
