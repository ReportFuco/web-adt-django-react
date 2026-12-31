import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Lock, Mail, User } from "lucide-react";

import { registerUser } from "../../services/api";
import { leerErrorCuenta } from "../../utils/erroresCuenta";
import AuthLayout from "./AuthLayout";
import AuthField from "./AuthField";
import { BOTON_CUENTA, ENLACE_CUENTA } from "./estilos";
import Cta from "../../components/ui/Cta";

const CAMPOS = ["username", "first_name", "last_name", "email", "password"];

function Register() {
  const navigate = useNavigate();
  const [aviso, setAviso] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    getValues,
    setError,
  } = useForm();

  const onSubmit = async (data) => {
    setAviso(null);
    const result = await registerUser({
      username: data.username,
      email: data.email,
      first_name: data.first_name,
      last_name: data.last_name,
      password: data.password,
      password2: data.confirmpassword,
    });
    if (result.success) {
      navigate("/login", { state: { aviso: "Tu cuenta está lista. Inicia sesión para entrar." } });
      return;
    }
    const { campos, general } = leerErrorCuenta(result.error, CAMPOS);
    Object.entries(campos).forEach(([campo, message], i) =>
      setError(campo, { type: "server", message }, { shouldFocus: i === 0 })
    );
    if (general) setAviso({ type: "error", text: general });
  };

  return (
    <AuthLayout
      title="Súmate a la pista"
      aviso={aviso}
      footer={
        <p>
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className={ENLACE_CUENTA}>
            Iniciar sesión
          </Link>
        </p>
      }
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <AuthField
            icon={User}
            label="Nombre"
            type="text"
            name="first_name"
            autoComplete="given-name"
            enterKeyHint="next"
            register={register}
            error={errors.first_name}
            validate={{
              required: "Escribe tu nombre",
              maxLength: { value: 15, message: "Máximo 15 caracteres" },
            }}
          />
          <AuthField
            icon={User}
            label="Apellido"
            type="text"
            name="last_name"
            autoComplete="family-name"
            enterKeyHint="next"
            register={register}
            error={errors.last_name}
            validate={{ required: "Escribe tu apellido" }}
          />
        </div>
        <AuthField
          icon={User}
          label="Usuario"
          type="text"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          ayuda="De 4 a 15 letras o números, sin espacios."
          register={register}
          error={errors.username}
          validate={{
            required: "Elige un nombre de usuario",
            minLength: { value: 4, message: "Mínimo 4 caracteres" },
            maxLength: { value: 15, message: "Máximo 15 caracteres" },
            pattern: { value: /^[A-Za-z0-9]+$/, message: "Solo letras y números, sin espacios" },
          }}
        />
        <AuthField
          icon={Mail}
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="email"
          enterKeyHint="next"
          register={register}
          error={errors.email}
          validate={{
            required: "Escribe tu correo",
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Revisa el correo, por ejemplo nombre@correo.cl" },
          }}
        />
        <AuthField
          icon={Lock}
          label="Contraseña"
          type="password"
          name="password"
          autoComplete="new-password"
          enterKeyHint="next"
          ayuda="Mínimo 8 caracteres, no solo números."
          register={register}
          error={errors.password}
          validate={{
            required: "Elige una contraseña",
            minLength: { value: 8, message: "Mínimo 8 caracteres" },
          }}
        />
        <AuthField
          icon={Lock}
          label="Repite la contraseña"
          type="password"
          name="confirmpassword"
          autoComplete="new-password"
          enterKeyHint="done"
          register={register}
          error={errors.confirmpassword}
          validate={{
            required: "Repite la contraseña",
            validate: (value) => value === getValues("password") || "Las contraseñas no coinciden",
          }}
        />
        <Cta type="submit" disabled={isSubmitting} className={BOTON_CUENTA}>
          {isSubmitting ? "Creando cuenta…" : "Crear cuenta"}
        </Cta>
      </form>
    </AuthLayout>
  );
}

export default Register;
