import { useId, useState } from "react";
import PropTypes from "prop-types";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Campo de los formularios de cuenta: etiqueta visible, ícono y error ligado
 * al input. Los de contraseña traen el botón para verla.
 */
function AuthField({ icon: Icon, label, type, name, register, validate, error, ayuda, className, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const esClave = type === "password";
  const inputProps = register ? register(name, validate) : { name };
  const nota = error?.message || ayuda;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-text">
        {label}
      </label>
      <div
        className={cn(
          "flex min-h-13 items-center gap-3 rounded-adt border bg-black/55 pl-3.5 backdrop-blur-md transition-colors duration-[var(--adt-dur-fast)] has-[input:focus]:border-white has-[input:focus]:bg-black/75 has-[input:focus]:ring-2 has-[input:focus]:ring-white",
          error ? "border-red-300" : "border-control-line"
        )}
      >
        <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-text-muted" />
        <input
          id={id}
          type={esClave && visible ? "text" : type}
          aria-invalid={Boolean(error)}
          aria-describedby={nota ? `${id}-nota` : undefined}
          className="min-w-0 flex-1 bg-transparent py-3 pr-3.5 text-base text-text outline-none! focus-visible:outline-none!"
          {...props}
          {...inputProps}
        />
        {esClave && (
          <button
            type="button"
            onClick={() => setVisible((previo) => !previo)}
            aria-pressed={visible}
            aria-label="Mostrar contraseña"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-adt text-text-muted hover:text-text"
          >
            {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
      </div>
      {nota && (
        <p id={`${id}-nota`} className={cn("mt-1.5 text-sm leading-snug", error ? "text-red-300" : "text-text-muted")}>
          {nota}
        </p>
      )}
    </div>
  );
}

AuthField.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  type: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  register: PropTypes.func,
  validate: PropTypes.object,
  error: PropTypes.shape({ message: PropTypes.string }),
  ayuda: PropTypes.string,
  className: PropTypes.string,
};

export default AuthField;
