import PropTypes from "prop-types";
import { Link } from "react-router-dom";

/** Temas de las noticias en letra grande (DESIGN.md §9.6); cada uno lleva al listado filtrado. */
function TopicRail({ temas }) {
  if (!temas?.length) return null;

  return (
    <nav aria-label="Noticias por tema" className="border-y border-line">
      <ul className="wrap flex flex-wrap items-baseline gap-x-8 gap-y-3 py-8">
        {temas.map(({ nombre, total }) => (
          <li key={nombre}>
            <Link
              to={`/noticias?tag=${encodeURIComponent(nombre)}`}
              aria-label={`${nombre}, ${total} ${total === 1 ? "noticia" : "noticias"}`}
              className="font-display inline-flex items-start gap-1.5 text-[clamp(1.375rem,3vw,2.5rem)] font-extrabold uppercase leading-none text-text-muted transition-colors duration-[var(--adt-dur-fast)] hover:text-text focus-visible:text-text"
            >
              {nombre}
              <span className="text-xs font-semibold tabular-nums">{total}</span>
            </Link>
          </li>
        ))}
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
