import PropTypes from "prop-types";
import PosterCard from "./PosterCard";
import { formatEventDateBadge } from "../../utils/eventDates";
import { usePrefetchDetail } from "../../queries/usePrefetchDetail";

/** Eventos del home como afiches (DESIGN.md §9.6): fecha en la etiqueta y lugar al pie. */
function EventPosters({ eventos }) {
  const { prefetchEvento } = usePrefetchDetail();

  return (
    <div className="grid grid-cols-2 gap-2 min-[561px]:gap-4 min-[1001px]:grid-cols-4">
      {eventos.map((evento) => (
        <PosterCard
          key={evento.id}
          to={`/eventos/${evento.id}/${evento.slug}`}
          image={evento.imagen}
          label={formatEventDateBadge(evento.fechas || [])}
          title={evento.nombre}
          detail={evento.lugar}
          onPrefetch={() => prefetchEvento(evento.slug)}
        />
      ))}
    </div>
  );
}

EventPosters.propTypes = {
  eventos: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      slug: PropTypes.string.isRequired,
      nombre: PropTypes.string.isRequired,
      imagen: PropTypes.string,
      lugar: PropTypes.string,
      fechas: PropTypes.array,
    }),
  ).isRequired,
};

export default EventPosters;
