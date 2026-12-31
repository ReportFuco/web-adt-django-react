import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import Seo from "../../components/common/Seo";
import TagFilterRow from "../../components/ui/TagFilterRow";
import PaginationControls from "../../components/ui/PaginationControls";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import EventAgenda, { EventAgendaSkeleton, NextEvent, PastEvents } from "../../components/events/EventAgenda";
import { qk } from "../../queries/keys";
import { fetchEventos } from "../../queries/fetchers";
import { getLocalDate } from "../../utils/eventDates";
import { contarTemas } from "../../utils/temas";

const MAX_PASADOS = 8;

function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tag = searchParams.get("tag");
  const page = Number(searchParams.get("page")) || 1;

  const listado = (filtro) => ({
    queryKey: qk.eventos.list(filtro),
    queryFn: () => fetchEventos(filtro),
  });
  const { data, isPending, isError, isPlaceholderData } = useQuery({
    ...listado({ tag: tag || undefined, proximos: true, page }),
    placeholderData: keepPreviousData,
  });
  // Solo se ofrecen etiquetas que llevan a algún evento próximo.
  const { data: proximos } = useQuery(listado({ tag: undefined, proximos: true, page: 1 }));
  const temas = contarTemas(proximos?.results ?? []).map(({ nombre }) => ({ id: nombre, nombre }));

  // El listado general trae primero lo que viene y después lo pasado, del más nuevo al más antiguo.
  const { data: general } = useQuery(listado({}));
  const hoy = new Date().setHours(0, 0, 0, 0);
  const pasados = (general?.results ?? [])
    .filter((evento) => evento.fecha_hora && getLocalDate(evento.fecha_hora) < hoy)
    .slice(0, MAX_PASADOS);

  const updateParams = (next) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([key, value]) => {
      if (value === null || value === undefined) params.delete(key);
      else params.set(key, value);
    });
    setSearchParams(params);
  };

  // Con un filtro o en otra página, todos van en la agenda: no hay un "próximo" que destacar.
  const destacar = !tag && page === 1;
  const eventos = data?.results ?? [];
  const agenda = destacar ? eventos.slice(1) : eventos;

  return (
    <>
      <Seo
        title="Eventos techno y música electrónica | Adictos al Techno"
        description="Agenda de eventos, fiestas y festivales de techno y música electrónica en Chile y el mundo."
        canonical="https://adictosaltechno.com/eventos"
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Eventos techno y música electrónica",
          url: "https://adictosaltechno.com/eventos",
          inLanguage: "es-CL",
        }}
      />

      <div className="wrap pb-6 pt-10 min-[641px]:pt-14">
        <h1 className="mb-10! mt-0! text-[clamp(1.75rem,3vw,2.75rem)]">Calendario de eventos</h1>

        {isPending ? (
          <EventAgendaSkeleton />
        ) : isError ? (
          <ErrorState description="No se pudieron cargar los eventos." />
        ) : (
          <div aria-busy={isPlaceholderData}>
            {destacar && eventos.length > 0 && <NextEvent evento={eventos[0]} />}

            {temas.length > 1 && (
              <div className={destacar ? "pt-14" : undefined}>
                <TagFilterRow
                  tags={temas}
                  activeTag={tag}
                  onSelect={(nextTag) => updateParams({ tag: nextTag, page: null })}
                />
              </div>
            )}

            {eventos.length > 0 ? (
              <EventAgenda eventos={agenda} />
            ) : (
              <EmptyState
                className="mb-10"
                description={tag ? `No hay eventos próximos con la etiqueta "${tag}".` : "No hay eventos próximos por ahora."}
              />
            )}
            <PaginationControls
              page={page}
              hasPrevious={Boolean(data.previous)}
              hasNext={Boolean(data.next)}
              onPrevious={() => updateParams({ page: page - 1 })}
              onNext={() => updateParams({ page: page + 1 })}
            />
            {destacar && <PastEvents eventos={pasados} />}
          </div>
        )}
      </div>
    </>
  );
}

export default EventsPage;
