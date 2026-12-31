import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import parse from "html-react-parser";

import { qk } from "../../queries/keys";
import { fetchEvento, fetchEventos } from "../../queries/fetchers";
import ErrorState from "../../components/ui/ErrorState";
import DetailGallery from "../../components/content/DetailGallery";
import SectionHead from "../../components/ui/SectionHead";
import { Afiche } from "../../components/events/EventAgenda";
import { EventFacts, EventHeader, EventLineup, EventPlace, EventSheetSkeleton } from "../../components/events/EventSheet";
import Seo from "../../components/common/Seo";
import NotFoundPage from "../NotFoundPage/NotFoundPage";
import { sanitizeHTML } from "../../utils/htmlSanitizer";
import { separarFicha } from "../../utils/fichaEvento";

function EventsDetailPage() {
  const { slug } = useParams();

  const eventoQuery = useQuery({
    queryKey: qk.eventos.detail(slug),
    queryFn: () => fetchEvento(slug),
    enabled: Boolean(slug),
    staleTime: 10 * 60 * 1000,
  });
  const relacionadosParams = { tag: undefined, proximos: true, page: 1 };
  const relacionadosQuery = useQuery({
    queryKey: qk.eventos.list(relacionadosParams),
    queryFn: () => fetchEventos(relacionadosParams),
  });

  const evento = eventoQuery.data;
  const eventos = relacionadosQuery.data?.results ?? [];

  const ficha = useMemo(
    () => (evento ? separarFicha(sanitizeHTML(evento.descripcion), evento.artistas) : null),
    [evento],
  );

  if (eventoQuery.error?.response?.status === 404) return <NotFoundPage />;
  if (eventoQuery.error) return <ErrorState className="my-24" description="No se pudo cargar el evento." />;
  if (!evento) return <EventSheetSkeleton />;

  const relacionados = eventos.filter((item) => item.id !== evento.id).slice(0, 4);

  return (
    <>
      <Seo {...evento.seo} />

      <EventHeader evento={evento} />
      <EventLineup artistas={ficha.lineup} />

      <section aria-label="Información del evento" className="border-t border-line">
        <div className="wrap grid gap-x-12 gap-y-8 py-10 min-[801px]:py-16 min-[1001px]:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
          <div className="min-w-0 max-w-[70ch]">
            <div className="rich-content text-lg text-text-soft [&>:first-child]:mt-0">{parse(ficha.texto)}</div>
            {evento.fotos?.length > 0 && (
              <div className="mt-10">
                <DetailGallery fotos={evento.fotos} />
              </div>
            )}
          </div>
          <EventFacts evento={evento} datos={ficha.datos} />
        </div>
      </section>

      <EventPlace evento={evento} />

      {relacionados.length > 0 && (
        <section className="wrap py-14" aria-labelledby="related-events-heading">
          <SectionHead
            kicker="Eventos"
            title="Lo que viene"
            headingId="related-events-heading"
            linkTo="/eventos"
            linkLabel="Ver calendario completo"
          />
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 min-[561px]:gap-x-4 min-[721px]:grid-cols-4">
            {relacionados.map((item) => (
              <li key={item.id}>
                <Afiche evento={item} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default EventsDetailPage;
