import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";

/**
 * Safari anterior a 26 no liga animaciones al scroll en CSS: ahí se calcula el
 * mismo avance (0 a 1 mientras la franja cruza la pantalla) a mano.
 */
function useScrollFallback(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node || CSS.supports("(animation-timeline: view()) and (animation-range: entry)")) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = node.getBoundingClientRect();
      const progress = (window.innerHeight - top) / (window.innerHeight + height);
      if (progress >= 0 && progress <= 1) node.style.setProperty("--avance", progress.toFixed(4));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

function Topic({ nombre, total, copy = false }) {
  return (
    <li className={copy ? "franja-copia" : undefined} aria-hidden={copy || undefined}>
      <Link
        to={`/noticias?tag=${encodeURIComponent(nombre)}`}
        tabIndex={copy ? -1 : undefined}
        aria-label={`${nombre}, ${total} ${total === 1 ? "noticia" : "noticias"}`}
        className="font-display inline-flex items-start gap-1.5 whitespace-nowrap text-[clamp(2rem,5vw,4rem)] font-extrabold uppercase leading-none text-text-muted transition-colors duration-[var(--adt-dur-fast)] hover:text-text focus-visible:text-text"
      >
        {nombre}
        <span className="text-xs font-semibold tabular-nums">{total}</span>
      </Link>
    </li>
  );
}

Topic.propTypes = {
  nombre: PropTypes.string.isRequired,
  total: PropTypes.number.isRequired,
  copy: PropTypes.bool,
};

/**
 * Temas de las noticias en letra grande (DESIGN.md §9.6); cada uno lleva al
 * listado filtrado. Dos filas que se cruzan al hacer scroll (`.franja-temas`,
 * index.css). La segunda fila y las repeticiones solo rellenan el ancho: no
 * existen para el teclado ni para lectores de pantalla.
 */
function TopicRail({ temas }) {
  const ref = useRef(null);
  useScrollFallback(ref);
  if (!temas?.length) return null;
  const invertidos = [...temas].reverse();

  return (
    <nav ref={ref} aria-label="Noticias por tema" className="franja-temas border-y border-line py-8 min-[641px]:py-12">
      <ul className="franja-fila">
        {temas.map((tema) => (
          <Topic key={tema.nombre} {...tema} />
        ))}
        {temas.map((tema) => (
          <Topic key={`copia-${tema.nombre}`} {...tema} copy />
        ))}
      </ul>
      <ul className="franja-fila franja-fila-inversa franja-copia" aria-hidden="true">
        {[0, 1].flatMap((vuelta) =>
          invertidos.map((tema) => <Topic key={`${vuelta}-${tema.nombre}`} {...tema} copy />),
        )}
      </ul>
    </nav>
  );
}

TopicRail.propTypes = {
  temas: PropTypes.arrayOf(
    PropTypes.shape({ nombre: PropTypes.string.isRequired, total: PropTypes.number.isRequired }),
  ),
};

export default TopicRail;
