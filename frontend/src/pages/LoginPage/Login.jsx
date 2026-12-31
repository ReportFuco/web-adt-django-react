import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Lock, User } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import AuthLayout from "./AuthLayout";
import AuthField from "./AuthField";
import { BOTON_CUENTA, ENLACE_CUENTA } from "./estilos";
import Cta from "../../components/ui/Cta";

function Login() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();
  const location = useLocation();
  const [aviso, setAviso] = useState(location.state?.aviso ? { type: "success", text: location.state.aviso } : null);
  const navigate = useNavigate();
  const { loginUser } = useAuth();

  const onSubmit = async (data) => {
    setAviso(null);
    const response = await loginUser(data.username.trim(), data.password);
    if (!response.success) {
      setAviso({ type: "error", text: response.error });
      return;
    }
    navigate("/");
  };

  return (
    <AuthLayout
      title="Entra a la pista"
      aviso={aviso}
      footer={
        <>
          <Link to="/register" className={ENLACE_CUENTA}>
            Crear cuenta
          </Link>
          <Link to="/forgot-password" className={ENLACE_CUENTA}>
            Olvidé mi contraseña
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <AuthField
          icon={User}
          label="Usuario o correo"
          type="text"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          register={register}
          error={errors.username}
          validate={{ required: "Escribe tu usuario o correo" }}
        />
        <AuthField
          icon={Lock}
          label="Contraseña"
          type="password"
          name="password"
          autoComplete="current-password"
          enterKeyHint="done"
          register={register}
          error={errors.password}
          validate={{ required: "Escribe tu contraseña" }}
        />
        <Cta type="submit" disabled={isSubmitting} className={BOTON_CUENTA}>
          {isSubmitting ? "Entrando…" : "Iniciar sesión"}
        </Cta>
      </form>
    </AuthLayout>
  );
}

export default Login;
