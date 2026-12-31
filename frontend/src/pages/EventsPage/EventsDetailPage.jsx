import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import parse from "html-react-parser";
import { Calendar, ExternalLink, MapPin } from "lucide-react";

import { qk } from "../../queries/keys";
import { fetchEvento, fetchEventos } from "../../queries/fetchers";
import ErrorState from "../../components/ui/ErrorState";
import DetailHero from "../../components/content/DetailHero";
import DetailGallery from "../../components/content/DetailGallery";
import DetailPageSkeleton from "../../components/content/DetailPageSkeleton";
import EventCards from "../../components/content/EventCards";
import SectionHead from "../../components/ui/SectionHead";
import { MetaRow, MetaItem } from "../../components/ui/MetaRow";
import Maps from "../../components/features/Maps";
import Seo from "../../components/common/Seo";
import NotFoundPage from "../NotFoundPage/NotFoundPage";
import { sanitizeHTML } from "../../utils/htmlSanitizer";
import { formatEventDateRange, formatEventTime, formatFullEventDate, getEventDateItems } from "../../utils/eventDates";

const SITUACIONES = { cancelado: "Cancelado", aplazado: "Aplazado", reprogramado: "Reprogramado" };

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
  const loadError = eventoQuery.error || relacionadosQuery.error;

  const cleanContent = evento ? sanitizeHTML(evento.descripcion) : "";

  if (eventoQuery.error?.response?.status === 404) return <NotFoundPage />;
  if (loadError) return <ErrorState className="my-24" description="No se pudo cargar el evento." />;
  if (!evento) return <DetailPageSkeleton type="evento" />;

  const eventDates = getEventDateItems(evento);
  const dateSummary = formatEventDateRange(eventDates);
  const relacionados = eventos.filter((item) => item.id !== evento.id).slice(0, 4);

  return (
    <>
      <Seo {...evento.seo} />

      <DetailHero
        kicker="Eventos"
        title={evento.nombre}
        breadcrumbItems={[{ label: "Inicio", to: "/" }, { label: "Eventos", to: "/eventos" }, { label: evento.nombre }]}
        imagen={evento.imagen}
        imageAlt={evento.nombre}
        meta={
          <MetaRow className="text-on-photo/70">
            {SITUACIONES[evento.situacion] && <MetaItem>{SITUACIONES[evento.situacion]}</MetaItem>}
            <MetaItem icon={MapPin}>{evento.lugar}</MetaItem>
            {dateSummary && <MetaItem icon={Calendar}>{dateSummary}</MetaItem>}
          </MetaRow>
        }
        tags={evento.tags}
      />

      <div className="wrap grid grid-cols-1 gap-8 py-12 min-[1101px]:grid-cols-[minmax(0,2fr)_380px]">
        <div className="flex flex-col gap-8">
          <article className="rich-content border border-line bg-surface p-6 text-text-soft md:p-10">
            {parse(cleanContent)}
          </article>

          <div className="grid gap-6 min-[721px]:grid-cols-2">
            <div className="border border-line bg-surface p-6">
              <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-text-muted">
                <Calendar className="h-4 w-4" /> Fechas
              </p>
              {eventDates.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {eventDates.map((dateItem, index) => (
                    <p key={dateItem.id ?? dateItem.fecha ?? index} className="font-body text-lg font-semibold normal-case">
                      {[formatFullEventDate(dateItem.fecha), formatEventTime(dateItem.hora)].filter(Boolean).join(" · ")}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="font-body text-lg font-semibold normal-case">Fecha por confirmar</p>
              )}
            </div>
            <div className="border border-line bg-surface p-6">
              <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-text-muted">
                <MapPin className="h-4 w-4" /> Ubicación
              </p>
              <p className="font-body text-lg font-semibold normal-case">{evento.lugar}</p>
              {evento.direccion && <p className="mt-2 text-sm text-text-muted">{evento.direccion}</p>}
            </div>
          </div>

          <DetailGallery fotos={evento.fotos} />
        </div>

        <div className="flex flex-col gap-8">
          <div className="border border-line bg-surface p-6">
            <h2 className="mb-5 text-xl">Tickets</h2>
            {evento.website && (
              <a
                href={evento.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-adt bg-text px-4 py-3 text-xs font-bold uppercase tracking-[0.1em] text-bg hover:bg-signal hover:text-on-signal"
              >
                <ExternalLink className="h-4 w-4" /> Sitio oficial
              </a>
            )}
            <div className="mt-6 border-t border-line pt-6">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-text-muted">Organizado por</p>
              <p className="text-text-soft">{evento.organizacion || "Organización del evento"}</p>
            </div>
          </div>

          <div className="border border-line bg-surface p-6">
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-text-muted">
              <MapPin className="h-4 w-4" /> Ubicación
            </p>
            <div className="h-56 overflow-hidden border border-line">
              <Maps direccion={evento.direccion} />
            </div>
            {evento.direccion && <p className="mt-4 text-sm text-text-muted">{evento.direccion}</p>}
          </div>
        </div>
      </div>

      {relacionados.length > 0 && (
        <section className="wrap py-12" aria-labelledby="related-events-heading">
          <SectionHead
            kicker="Eventos"
            title="Otros próximos eventos"
            headingId="related-events-heading"
            linkTo="/eventos"
            linkLabel="Ver calendario completo"
          />
          <EventCards eventos={relacionados} />
        </section>
      )}
    </>
  );
}

export default EventsDetailPage;
