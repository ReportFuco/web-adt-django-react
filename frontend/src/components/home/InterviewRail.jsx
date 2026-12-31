import { useRef } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Media from "../ui/Media";
import { usePrefetchDetail } from "../../queries/usePrefetchDetail";

const ARROW =
  "flex h-11 w-11 items-center justify-center rounded-adt border border-line transition-colors duration-[var(--adt-dur-fast)] hover:border-signal hover:text-signal";

/** Retratos en una fila que se desliza (DESIGN.md §9.6), con el título sobre la foto. */
function InterviewRail({ entrevistas }) {
  const listRef = useRef(null);
  const { prefetchEntrevista } = usePrefetchDetail();
  if (!entrevistas?.length) return null;

  const slide = (direction) =>
    listRef.current?.scrollBy({ left: direction * listRef.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div>
      <ul ref={listRef} className="flex snap-x gap-4 overflow-x-auto pb-4 [scrollbar-width:thin]">
        {entrevistas.map((entrevista) => (
          <li key={entrevista.id} className="w-[76vw] max-w-[320px] shrink-0 snap-start">
            <Link
              to={`/entrevistas/${entrevista.slug}`}
              onMouseEnter={() => prefetchEntrevista(entrevista.slug)}
              onFocus={() => prefetchEntrevista(entrevista.slug)}
              className="group relative block focus-visible:outline-offset-[-4px]!"
            >
              <Media
                ratio="45"
                src={entrevista.imagen_portada}
                alt=""
                credit={entrevista.credito_foto_portada}
                creditPosition="top"
                zoom
              />
              <span className="absolute inset-x-0 bottom-0 z-[1] bg-gradient-to-t from-black/95 via-black/70 to-transparent p-5 pt-20 text-on-photo">
                <span className="line-clamp-4 text-lg font-bold leading-tight group-hover:underline">
                  {entrevista.cita_destacada ? `“${entrevista.cita_destacada}”` : entrevista.artista}
                </span>
                {entrevista.cita_destacada && (
                  <span className="mt-2 block text-sm text-on-photo/80">{entrevista.artista}</span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-2 hidden justify-end gap-2 min-[641px]:flex">
        <button type="button" onClick={() => slide(-1)} aria-label="Entrevistas anteriores" className={ARROW}>
          <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
        </button>
        <button type="button" onClick={() => slide(1)} aria-label="Más entrevistas" className={ARROW}>
          <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

InterviewRail.propTypes = {
  entrevistas: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      slug: PropTypes.string.isRequired,
      artista: PropTypes.string.isRequired,
      imagen_portada: PropTypes.string,
      credito_foto_portada: PropTypes.string,
      cita_destacada: PropTypes.string,
    }),
  ),
};

export default InterviewRail;
