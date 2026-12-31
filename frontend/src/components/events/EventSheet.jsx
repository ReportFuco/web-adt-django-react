import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ChevronLeft, Navigation } from "lucide-react";
import Media from "../ui/Media";
import Skeleton from "../ui/Skeleton";
import Maps from "../features/Maps";
import { Entradas } from "./EventAgenda";
import {
  SITUACIONES,
  formatCountdown,
  formatEventDateRange,
  formatEventTime,
  getEventDateItems,
  getNextDateItem,
} from "../../utils/eventDates";

const GRILLA = "grid gap-6 min-[801px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[801px]:gap-12";
const BOTON =
  "inline-flex min-h-11 items-center gap-2 rounded-adt px-6 text-[0.8125rem] font-bold uppercase tracking-[0.06em] transition-colors duration-[var(--adt-dur-fast)]";

const confirmado = (valor) => (valor && !/\bpor conf/i.test(valor) ? valor : "");

const eventoShape = PropTypes.shape({
  nombre: PropTypes.string.isRequired,
  imagen: PropTypes.string,
  lugar: PropTypes.string,
  direccion: PropTypes.string,
  website: PropTypes.string,
  situacion: PropTypes.string,
  fechas: PropTypes.array,
});

const buscable = (evento) => [confirmado(evento.lugar), confirmado(evento.direccion)].filter(Boolean).join(", ");
const comoLlegar = (evento) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(buscable(evento))}`;

/** Portada de la ficha: afiche completo y, al lado, cuánto falta, cuándo, dónde y las entradas. */
export function EventHeader({ evento }) {
  const proxima = getNextDateItem(evento);
  const falta = formatCountdown(proxima?.fecha);
  const situacion = SITUACIONES[evento.situacion];
  const aviso = situacion || falta || (proxima ? "Ya pasó" : "Fecha por confirmar");
  const vigente = Boolean(falta || !proxima);
  const cuando = [formatEventDateRange(getEventDateItems(evento)), formatEventTime(proxima?.hora)].filter(Boolean);

  return (
    <header className="wrap pb-10 pt-5 min-[801px]:pb-16 min-[801px]:pt-8">
      <Link
        to="/eventos"
        className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-text-muted hover:text-text"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
        Calendario de eventos
      </Link>
      <div className={`${GRILLA} items-center`}>
        <Media
          ratio="45"
          sizes="(max-width: 800px) 100vw, 560px"
          src={evento.imagen}
          alt={`Afiche de ${evento.nombre}`}
          priority
          className="w-full max-w-[560px]"
        />
        <div>
          <p className="titulo-afiche text-[clamp(3.75rem,11vw,10rem)] leading-[0.82]!">{aviso}</p>
          <h1 className="mb-4! mt-6! max-w-[24ch] text-balance text-[clamp(1.75rem,3.2vw,3rem)]">{evento.nombre}</h1>
          {cuando.length > 0 && (
            <p className="text-lg font-semibold first-letter:uppercase">{cuando.join(", ")}</p>
          )}
          <p className="text-text-soft">{confirmado(evento.lugar) || "Lugar por confirmar"}</p>
          <div className="mt-8 flex flex-wrap gap-3 empty:hidden">
            {vigente && (
              <Entradas evento={evento} className={`${BOTON} bg-text text-bg hover:bg-signal hover:text-on-signal`} />
            )}
            {vigente && buscable(evento) && (
              <a
                href={comoLlegar(evento)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${BOTON} border border-control-line hover:border-text`}
              >
                <Navigation className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                Cómo llegar
              </a>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

EventHeader.propTypes = { evento: eventoShape.isRequired };

/** Line up como en un cartel: nombres corridos en letra de afiche. */
export function EventLineup({ artistas }) {
  if (!artistas.length) return null;
  return (
    <section aria-labelledby="line-up" className="border-t border-line">
      <div className="wrap py-10 min-[801px]:py-16">
        <h2 id="line-up" className="mb-6! mt-0! text-xl">
          Line up
        </h2>
        <ul className="titulo-afiche flex flex-wrap gap-x-[0.22em] gap-y-1 text-[clamp(2.25rem,6vw,5.5rem)]">
          {artistas.map((artista, index) => (
            <li key={artista} className="min-w-0 max-w-full break-words">
              {artista}
              {index < artistas.length - 1 && (
                <span aria-hidden="true" className="ml-[0.22em] font-normal text-text-muted">
                  /
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

EventLineup.propTypes = { artistas: PropTypes.arrayOf(PropTypes.string).isRequired };

/** Horario, precio y organizador en una lista; el lugar ya va con el mapa. */
export function EventFacts({ evento, datos }) {
  const filas = [
    ...datos.filter(({ nombre }) => !/^(lugar|ubicaci[oó]n|direcci[oó]n)$/i.test(nombre)),
    ...(evento.organizacion ? [{ nombre: "Organiza", valor: evento.organizacion }] : []),
  ];
  if (!filas.length) return null;
  return (
    <dl className="m-0 self-start">
      {filas.map(({ nombre, valor }) => (
        <div key={nombre + valor} className="border-t border-line py-4">
          <dt className="text-sm text-text-muted">{nombre || "Importante"}</dt>
          <dd className="m-0 mt-1 text-lg font-semibold leading-snug first-letter:uppercase">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

EventFacts.propTypes = {
  evento: PropTypes.shape({ organizacion: PropTypes.string }).isRequired,
  datos: PropTypes.arrayOf(PropTypes.shape({ nombre: PropTypes.string, valor: PropTypes.string })).isRequired,
};

/** Una sola ubicación: nombre del lugar en grande y el mapa a color, ancho completo. */
export function EventPlace({ evento }) {
  const consulta = buscable(evento);
  if (!consulta) return null;
  return (
    <section aria-labelledby="donde" className="border-t border-line">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pb-8 pt-10 min-[801px]:pt-16">
        <div>
          <h2 id="donde" className="titulo-afiche m-0! text-[clamp(2.5rem,6vw,5.5rem)]">
            {confirmado(evento.lugar) || confirmado(evento.direccion)}
          </h2>
          {confirmado(evento.lugar) && confirmado(evento.direccion) && (
            <p className="mb-0 mt-2 text-lg text-text-soft">{evento.direccion}</p>
          )}
        </div>
        <a
          href={comoLlegar(evento)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${BOTON} border border-control-line hover:border-text`}
        >
          <Navigation className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
          Cómo llegar
        </a>
      </div>
      <div className="h-[clamp(320px,52svh,520px)] bg-surface">
        <Maps consulta={consulta} />
      </div>
    </section>
  );
}

EventPlace.propTypes = { evento: eventoShape.isRequired };

export function EventSheetSkeleton() {
  return (
    <div role="status" aria-busy="true" className="wrap pb-10 pt-5 min-[801px]:pb-16 min-[801px]:pt-8">
      <span className="sr-only">Cargando evento…</span>
      <div className="mb-3 h-11" />
      <div className={`${GRILLA} items-center`}>
        <Skeleton className="aspect-[4/5] w-full max-w-[560px]" />
        <div>
          <Skeleton className="h-24 w-3/4 min-[801px]:h-36" />
          <Skeleton className="mt-6 h-10 w-full max-w-md" />
          <Skeleton className="mt-4 h-6 w-64" />
          <Skeleton className="mt-8 h-11 w-40" />
        </div>
      </div>
    </div>
  );
}
