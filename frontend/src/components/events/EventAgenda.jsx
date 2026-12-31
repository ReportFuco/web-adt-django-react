import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import Cta from "../ui/Cta";
import Media from "../ui/Media";
import Skeleton from "../ui/Skeleton";
import { usePrefetchDetail } from "../../queries/usePrefetchDetail";
import {
  SITUACIONES,
  formatCountdown,
  formatEventDateBadge,
  formatEventDateRange,
  formatEventTime,
  getEventDateItems,
  getNextDateItem,
  groupEventsByMonth,
} from "../../utils/eventDates";

const hrefOf = (evento) => `/eventos/${evento.id}/${evento.slug}`;

const conEntradas = (evento) =>
  /^https?:\/\//.test(evento.website ?? "") && !["cancelado", "aplazado"].includes(evento.situacion);

const eventoShape = PropTypes.shape({
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  slug: PropTypes.string.isRequired,
  nombre: PropTypes.string.isRequired,
  imagen: PropTypes.string,
  lugar: PropTypes.string,
  direccion: PropTypes.string,
  website: PropTypes.string,
  situacion: PropTypes.string,
  fechas: PropTypes.array,
});

/** Enlace a las entradas; no aparece si el evento no tiene o está suspendido. */
export function Entradas({ evento, className }) {
  if (!conEntradas(evento)) return null;
  return (
    <a
      href={evento.website}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Entradas para ${evento.nombre} (se abre en otra pestaña)`}
      className={className}
    >
      Entradas
      <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
    </a>
  );
}

Entradas.propTypes = { evento: eventoShape.isRequired, className: PropTypes.string };

/** El evento que viene, con el afiche completo y cuánto falta (DESIGN.md §9.6). */
export function NextEvent({ evento }) {
  const proxima = getNextDateItem(evento);
  const aviso = SITUACIONES[evento.situacion] || formatCountdown(proxima?.fecha);

  return (
    <article className="grid items-center gap-6 min-[801px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[801px]:gap-12">
      <Link to={hrefOf(evento)} tabIndex={-1} aria-hidden="true" className="group block max-w-[560px] overflow-hidden">
        <Media ratio="45" sizes="(max-width: 800px) 100vw, 560px" src={evento.imagen} priority />
      </Link>
      <div>
        <p className="titulo-afiche text-[clamp(4rem,12vw,10.5rem)] leading-[0.82]!">{aviso}</p>
        <h2 className="mb-4! mt-6! max-w-[20ch] text-balance text-[clamp(1.75rem,3.4vw,3rem)]">
          <Link to={hrefOf(evento)} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {evento.nombre}
          </Link>
        </h2>
        <p className="text-lg font-semibold first-letter:uppercase">
          {[formatEventDateRange(getEventDateItems(evento)), formatEventTime(proxima?.hora)].filter(Boolean).join(", ")}
        </p>
        <p className="text-text-soft">{[evento.lugar, evento.direccion].filter(Boolean).join(", ")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Entradas
            evento={evento}
            className="inline-flex min-h-11 items-center gap-2 rounded-adt bg-text px-6 text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-bg transition-colors duration-[var(--adt-dur-fast)] hover:bg-signal hover:text-on-signal"
          />
          <Cta to={hrefOf(evento)} variant="ghost">
            Ver evento
          </Cta>
        </div>
      </div>
    </article>
  );
}

NextEvent.propTypes = { evento: eventoShape.isRequired };

/**
 * Afiche sin texto encima: los afiches ya traen el suyo. La fecha y el lugar
 * van abajo, siempre en el mismo orden, para recorrerlos de una mirada.
 */
export function Afiche({ evento }) {
  const { prefetchEvento } = usePrefetchDetail();
  const prefetch = () => prefetchEvento(evento.slug);
  const situacion = SITUACIONES[evento.situacion];

  return (
    <article className="flex h-full flex-col">
      <Link to={hrefOf(evento)} onMouseEnter={prefetch} onFocus={prefetch} className="group block">
        <Media ratio="45" src={evento.imagen} />
        <span className="titulo-afiche mt-3 block text-[clamp(1.5rem,2.2vw,2rem)]">
          {formatEventDateBadge(getEventDateItems(evento))}
        </span>
        {situacion && <span className="mt-1 inline-block bg-text px-2 py-0.5 text-xs font-bold text-bg">{situacion}</span>}
        <span className="mt-1.5 block font-bold leading-snug group-hover:underline group-hover:underline-offset-4">
          {evento.nombre}
        </span>
        <span className="mt-0.5 block text-sm text-text-muted">{evento.lugar}</span>
      </Link>
      <Entradas
        evento={evento}
        className="mt-1 inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-bold underline decoration-line underline-offset-4 hover:decoration-current"
      />
    </article>
  );
}

Afiche.propTypes = { evento: eventoShape.isRequired };

/** Afiches agrupados por mes; en escritorio el mes acompaña al bajar (DESIGN.md §9.6). */
function EventAgenda({ eventos }) {
  return groupEventsByMonth(eventos).map(({ clave, mes, anio, eventos: delMes }) => (
    <section
      key={clave}
      aria-labelledby={`mes-${clave}`}
      className="grid gap-x-8 gap-y-5 border-t border-line py-8 min-[1001px]:grid-cols-[200px_minmax(0,1fr)] min-[1001px]:py-10"
    >
      <h2
        id={`mes-${clave}`}
        className="titulo-afiche m-0! flex items-baseline gap-3 self-start text-[clamp(2.5rem,4vw,3.5rem)] min-[1001px]:sticky min-[1001px]:top-44 min-[1001px]:block"
      >
        {mes}
        {anio && <span className="text-[0.5em] text-text-muted min-[1001px]:mt-1 min-[1001px]:block">{anio}</span>}
      </h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 min-[561px]:gap-x-4 min-[721px]:grid-cols-4">
        {delMes.map((evento) => (
          <li key={evento.id}>
            <Afiche evento={evento} />
          </li>
        ))}
      </ul>
    </section>
  ));
}

EventAgenda.propTypes = { eventos: PropTypes.arrayOf(eventoShape).isRequired };

/** Eventos anteriores: solo texto y foto chica, para que no compitan con lo que viene. */
export function PastEvents({ eventos }) {
  if (!eventos?.length) return null;
  return (
    <section aria-labelledby="ya-pasaron" className="border-t border-line py-10">
      <h2 id="ya-pasaron" className="mb-6! mt-0! text-[clamp(1.5rem,2.4vw,2.25rem)]">
        Ya pasaron
      </h2>
      <ul className="grid gap-x-8 min-[801px]:grid-cols-2">
        {eventos.map((evento) => (
          <li key={evento.id} className="border-t border-line">
            <Link to={hrefOf(evento)} className="group flex items-center gap-4 py-4">
              <Media ratio="11" sizes="80px" src={evento.imagen} className="w-20 shrink-0 grayscale group-hover:grayscale-0" />
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">
                  {evento.nombre}
                </span>
                <span className="mt-1 block text-sm text-text-muted first-letter:uppercase">
                  {formatEventDateRange(getEventDateItems(evento))}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

PastEvents.propTypes = { eventos: PropTypes.arrayOf(eventoShape) };

export function EventAgendaSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid items-center gap-6 min-[801px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[801px]:gap-12"
    >
      <span className="sr-only">Cargando agenda de eventos…</span>
      <Skeleton className="aspect-[4/5] w-full max-w-[560px] rounded-none" />
      <div>
        <Skeleton className="h-[clamp(3.5rem,10vw,9rem)] w-4/5 rounded-none" />
        <Skeleton className="mt-6 h-10 w-3/5" />
        <Skeleton className="mt-4 h-5 w-2/5" />
      </div>
    </div>
  );
}

export default EventAgenda;
