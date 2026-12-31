import PropTypes from "prop-types";
import escenario from "../../assets/escenario.webp";
import escenarioVertical from "../../assets/escenario-vertical.webp";
import { cn } from "@/lib/utils";

/**
 * Páginas de cuenta (DESIGN.md §9.10): la foto del escenario va a sangre bajo
 * el header transparente y el formulario queda sobre la oscuridad del público,
 * sin caja. Es una escena oscura en ambos temas. Al entrar a un campo suben
 * las luces (index.css, `.escena`).
 */
function AuthLayout({ title, lead, aviso, children, footer }) {
  return (
    <section data-hero-bajo-header="" className="escena relative isolate overflow-hidden">
      <picture>
        <source media="(min-width: 900px)" srcSet={escenario} />
        <img src={escenarioVertical} alt="" fetchPriority="high" className="escena-foto" />
      </picture>
      <div aria-hidden="true" className="escena-sombra" />

      <div className="wrap relative grid min-h-[calc(100svh-32px)] content-end gap-8 pb-12 pt-[clamp(11rem,34svh,20rem)] min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] min-[900px]:items-end min-[900px]:gap-16 min-[900px]:pb-20 min-[900px]:pt-32">
        <div className="max-w-xl min-[900px]:max-w-none">
          <h1 className="titulo-afiche m-0! text-balance text-[clamp(4rem,17vw,9rem)] [word-spacing:0.08em] leading-[0.84]! min-[900px]:text-[clamp(6rem,11vw,10.5rem)]">{title}</h1>
          {lead && <p className="mt-4 max-w-[34ch] text-lg leading-snug text-text-soft">{lead}</p>}
        </div>

        <div className="w-full max-w-xl">
          <div role="status" aria-live="polite">
            {aviso && (
              <p
                className={cn(
                  "mb-5 border-l-4 bg-black/70 px-4 py-3 text-base leading-snug",
                  aviso.type === "error" ? "border-red-300 text-red-200" : "border-white text-text"
                )}
              >
                {aviso.text}
              </p>
            )}
          </div>
          {children}
          {footer && <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 text-base">{footer}</div>}
        </div>
      </div>
    </section>
  );
}

AuthLayout.propTypes = {
  title: PropTypes.node.isRequired,
  lead: PropTypes.node,
  aviso: PropTypes.shape({ type: PropTypes.oneOf(["error", "success"]), text: PropTypes.string }),
  children: PropTypes.node.isRequired,
  footer: PropTypes.node,
};

export default AuthLayout;
