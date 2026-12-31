import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import Media from "../ui/Media";
import Skeleton from "../ui/Skeleton";
import { cn } from "@/lib/utils";
import { formatShortDate } from "../../utils/formatDate";
import { readingTimeMinutes } from "../../utils/textExcerpt";
import { usePrefetchDetail } from "../../queries/usePrefetchDetail";

// Anchos sobre 12 columnas; el ciclo mezcla fotos apaisadas y retratos.
const ANCHOS = [
  "min-[901px]:col-span-7",
  "min-[901px]:col-span-5",
  "min-[901px]:col-span-5",
  "min-[901px]:col-span-7",
  "min-[901px]:col-span-4",
  "min-[901px]:col-span-4",
  "min-[901px]:col-span-4",
];

const entrevistaShape = PropTypes.shape({
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  slug: PropTypes.string.isRequired,
  artista: PropTypes.string.isRequired,
  contenido: PropTypes.string,
  imagen_portada: PropTypes.string,
  credito_foto_portada: PropTypes.string,
  cita_destacada: PropTypes.string,
  fecha_publicacion: PropTypes.string,
});

/** La cita manda; si la entrevista no tiene, el título ocupa su lugar. */
function Voz({ entrevista, portada = false }) {
  const { cita_destacada: cita, artista } = entrevista;
  // Un texto largo va más chico y más ancho, para no tapar la cara.
  const largo = (cita || artista).length > 55;
  return (
    <>
      <span
        className={cn(
          "titulo-afiche block text-balance",
          portada && (largo ? "max-w-[24ch] text-[clamp(2.125rem,5.2vw,4.75rem)]" : "max-w-[17ch] text-[clamp(2.75rem,7.2vw,6.5rem)]"),
          !portada && "line-clamp-5",
          !portada && (largo ? "max-w-[30ch] text-[clamp(1.5rem,2.2vw,2.125rem)]" : "max-w-[22ch] text-[clamp(1.875rem,3.1vw,2.875rem)]"),
        )}
      >
        {cita ? `“${cita}”` : artista}
      </span>
      {cita && (
        <span
          className={cn(
            "mt-4 block max-w-[52ch] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4",
            portada ? "text-base min-[641px]:text-xl" : "line-clamp-2 text-[0.9375rem]",
          )}
        >
          {artista}
        </span>
      )}
    </>
  );
}

Voz.propTypes = { entrevista: entrevistaShape.isRequired, portada: PropTypes.bool };

/** Entrevista más reciente, a todo el ancho (DESIGN.md §9.6). */
export function InterviewLead({ entrevista }) {
  const { prefetchEntrevista } = usePrefetchDetail();
  const prefetch = () => prefetchEntrevista(entrevista.slug);

  return (
    <Link
      to={`/entrevistas/${entrevista.slug}`}
      onMouseEnter={prefetch}
      onFocus={prefetch}
      className="group relative block overflow-hidden bg-black focus-visible:outline-offset-[-4px]!"
    >
      <Media
        forma="portada"
        src={entrevista.imagen_portada}
        credit={entrevista.credito_foto_portada}
        creditPosition="top"
        priority
        className="aspect-auto h-[clamp(520px,78svh,820px)] [&_img]:object-[center_30%]"
      />
      <span className="absolute inset-0 z-[1] flex items-end bg-gradient-to-t from-black/90 via-black/45 to-black/10 text-on-photo">
        <span className="wrap block pb-8 min-[641px]:pb-14">
          <Voz entrevista={entrevista} portada />
          <span className="mt-3 block text-sm text-on-photo/75">
            {formatShortDate(entrevista.fecha_publicacion)}, {readingTimeMinutes(entrevista.contenido)} min de lectura
          </span>
        </span>
      </span>
    </Link>
  );
}

InterviewLead.propTypes = { entrevista: entrevistaShape.isRequired };

/** Muro de voces: fotos de distinto ancho con la cita en letra de afiche (DESIGN.md §9.6). */
function InterviewWall({ entrevistas }) {
  const { prefetchEntrevista } = usePrefetchDetail();
  if (!entrevistas?.length) return null;

  return (
    <ul className="grid gap-2 min-[561px]:gap-4 min-[641px]:grid-cols-2 min-[901px]:grid-cols-12">
      {entrevistas.map((entrevista, index) => {
        const prefetch = () => prefetchEntrevista(entrevista.slug);
        return (
          <li key={entrevista.id} className={ANCHOS[index % ANCHOS.length]}>
            <Link
              to={`/entrevistas/${entrevista.slug}`}
              onMouseEnter={prefetch}
              onFocus={prefetch}
              className="mov-afiche group relative block overflow-hidden focus-visible:outline-offset-[-4px]!"
            >
              <Media
                forma="portada"
                src={entrevista.imagen_portada}
                credit={entrevista.credito_foto_portada}
                creditPosition="top"
                zoom
                className="aspect-[4/5] min-[901px]:aspect-auto min-[901px]:h-[clamp(440px,42vw,600px)] [&_img]:object-[center_30%]"
              />
              <span className="absolute inset-0 z-[1] flex flex-col justify-end bg-gradient-to-t from-black/95 via-black/55 via-45% to-transparent to-85% p-5 text-on-photo min-[641px]:p-7">
                <Voz entrevista={entrevista} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

InterviewWall.propTypes = { entrevistas: PropTypes.arrayOf(entrevistaShape) };

export function InterviewPageSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Cargando entrevistas…</span>
      <Skeleton className="h-[clamp(520px,78svh,820px)] w-full rounded-none" />
    </div>
  );
}

export default InterviewWall;
