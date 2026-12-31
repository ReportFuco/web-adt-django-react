import { useEffect, useState } from "react";
import { franjaMensaje, trackFranjaClick } from "../../services/api";

const BAR = "flex min-h-8 items-center justify-center bg-black px-4 py-1.5 text-center text-xs font-semibold leading-tight text-white";

/**
 * Mensaje fijo sobre el header (DESIGN.md §9.4). Se edita en el admin, en
 * «Franja superior»: manda la más nueva. Sin franja, la barra no aparece.
 * Negro en ambos temas: es una franja de la marca, no de la interfaz.
 */
function AnnouncementBar() {
  // undefined = cargando; se reserva el alto para que no empuje la página.
  const [franja, setFranja] = useState(undefined);

  useEffect(() => {
    let cancelled = false;
    franjaMensaje().then((data) => {
      if (!cancelled) setFranja(data?.contenido ? data : null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (franja === null) return null;
  if (!franja) return <div aria-hidden="true" className={BAR} />;

  return (
    <div className={BAR}>
      {franja.url ? (
        <a
          href={franja.url}
          onClick={() => trackFranjaClick(franja.id)}
          className="underline-offset-4 hover:underline focus-visible:outline-white!"
        >
          {franja.contenido}
        </a>
      ) : (
        <span>{franja.contenido}</span>
      )}
    </div>
  );
}

export default AnnouncementBar;
