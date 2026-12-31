import { Fragment } from "react";
import PropTypes from "prop-types";

import Seo from "../../components/common/Seo";
import Hero from "../../components/home/Hero";
import HeroSkeleton from "../../components/home/HeroSkeleton";
import HeroSupport from "../../components/home/HeroSupport";
import HeroSupportSkeleton from "../../components/home/HeroSupportSkeleton";
import Headlines from "../../components/home/Headlines";
import Gallery from "../../components/home/Gallery";
import CommunityStats from "../../components/home/CommunityStats";
import ContactForm from "../../components/home/ContactForm";
import NewsMosaic, { NewsMosaicSkeleton } from "../../components/home/NewsMosaic";
import TopicRail from "../../components/home/TopicRail";
import ListenSection from "../../components/home/ListenSection";
import InterviewRail from "../../components/home/InterviewRail";
import EventPosters from "../../components/home/EventPosters";
import SectionHead from "../../components/ui/SectionHead";
import Cta from "../../components/ui/Cta";
import Skeleton from "../../components/ui/Skeleton";
import AdSlot from "../../components/ui/AdSlot";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import { trackAnuncioClick } from "../../services/api";
import useHomeData from "../../hooks/useHomeData";

const SECTION = "wrap py-14 min-[641px]:py-20";

/** Anuncio del home; si no hay uno para esa ubicación, no ocupa espacio. */
function AdBillboard({ anuncio }) {
  if (!anuncio) return null;
  return (
    <div className="wrap py-12">
      <AdSlot
        variant="billboard"
        title={anuncio.titulo}
        href={anuncio.enlace}
        ctaLabel={anuncio.cta_text || "Ver más"}
        onCtaClick={() => trackAnuncioClick(anuncio.id)}
      />
    </div>
  );
}

AdBillboard.propTypes = {
  anuncio: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    titulo: PropTypes.string,
    enlace: PropTypes.string,
    cta_text: PropTypes.string,
  }),
};

function MainPage() {
  const { heroNews, events, pastEvents, interviews, gallery, ads, videos } = useHomeData();

  const heroSlides = heroNews.data?.heroSlides ?? [];
  const heroSupportItems = heroNews.data?.heroSupportItems ?? [];
  const newsListItems = heroNews.data?.newsListItems ?? [];
  const eventosList = events.data ?? [];
  const pasados = pastEvents.data ?? [];
  const entrevistasList = interviews.data ?? [];
  const galeriaList = gallery.data ?? [];
  const adsData = ads.data ?? {};
  // Agenda, videos y anuncios pueden venir vacíos: hasta saberlo no se arma lo que va
  // bajo la portada, así nada ya visible se corre cuando desaparece un hueco.
  const feedReady = !heroNews.loading && !events.loading && !pastEvents.loading && !interviews.loading && !ads.loading;

  return (
    <>
      <Seo
        title="Adictos al Techno | Noticias de techno, eventos y cultura electrónica"
        description="Noticias de techno, eventos electrónicos, entrevistas y cultura club en Chile y el mundo. Sigue la escena techno, artistas, lanzamientos y festivales en Adictos al Techno."
        canonical="https://adictosaltechno.com/"
        schema={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Adictos al Techno",
          url: "https://adictosaltechno.com/",
          inLanguage: "es-CL",
          description: "Noticias de techno, eventos electrónicos, entrevistas y cultura club en Chile y el mundo.",
        }}
      />

      <h1 className="sr-only">Adictos al Techno: noticias, eventos y cultura electrónica</h1>

      {heroNews.loading ? (
        <section aria-labelledby="hero-heading">
          <h2 className="sr-only" id="hero-heading">
            Historia principal
          </h2>
          <HeroSkeleton />
          <HeroSupportSkeleton />
        </section>
      ) : heroSlides.length ? (
        <section aria-labelledby="hero-heading">
          <h2 className="sr-only" id="hero-heading">
            Historia principal
          </h2>
          <Hero slides={heroSlides} />
          <HeroSupport items={heroSupportItems} />
        </section>
      ) : (
        <div className="wrap py-12">
          {heroNews.error ? (
            <ErrorState description="No se pudo cargar la portada." />
          ) : (
            <EmptyState description="Todavía no hay noticias destacadas para mostrar en portada." />
          )}
        </div>
      )}

      {feedReady ? (
        <Fragment key="feed">
          <Headlines eventos={eventosList.slice(0, 3)} />

          <AdBillboard anuncio={adsData.betweenNewsEvents} />

          <section className={SECTION} aria-labelledby="news-heading">
            <SectionHead
              kicker="Noticias"
              title="Últimas noticias"
              headingId="news-heading"
              linkTo="/noticias"
              linkLabel="Ver todas las noticias"
            />
            {newsListItems.length ? (
              <NewsMosaic noticias={newsListItems} masLeidas={heroNews.data.masLeidas} />
            ) : heroNews.error ? (
              <ErrorState description="No se pudieron cargar las noticias." />
            ) : (
              <EmptyState description="Todavía no hay noticias publicadas." />
            )}
          </section>

          <TopicRail temas={heroNews.data?.temas} />

          <ListenSection videos={videos} />

          <section className={SECTION} aria-labelledby="events-heading">
            <SectionHead
              kicker="Eventos"
              title={eventosList.length || events.error || !pasados.length ? "Próximos eventos" : "Las últimas fechas"}
              headingId="events-heading"
              linkTo="/eventos"
              linkLabel="Ver calendario completo"
            />
            {eventosList.length ? (
              <EventPosters eventos={eventosList.slice(0, 8)} />
            ) : events.error ? (
              <ErrorState description="No se pudieron cargar los eventos." />
            ) : pasados.length ? (
              <>
                <EventPosters eventos={pasados} />
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-line p-6">
                  <span className="text-lg font-bold leading-snug">
                    Aún no hay fechas próximas en la agenda. ¿Organizas una?
                  </span>
                  <Cta to="/#contacto">Cuéntanos</Cta>
                </div>
              </>
            ) : (
              <EmptyState description="No hay eventos próximos por ahora." />
            )}
          </section>

          <AdBillboard anuncio={adsData.betweenEventsInterviews} />

          <section className={`${SECTION} pt-0!`} aria-labelledby="interviews-heading">
            <SectionHead
              kicker="Entrevistas"
              title="Voces de la escena"
              headingId="interviews-heading"
              linkTo="/entrevistas"
              linkLabel="Ver todas las entrevistas"
            />
            {entrevistasList.length ? (
              <InterviewRail entrevistas={entrevistasList} />
            ) : interviews.error ? (
              <ErrorState description="No se pudieron cargar las entrevistas." />
            ) : (
              <EmptyState description="Todavía no hay entrevistas publicadas." />
            )}
          </section>

          <AdBillboard anuncio={adsData.afterInterviews} />

          {(gallery.loading || gallery.error || galeriaList.length > 0) && (
            <section className="bg-bg-soft py-14 min-[641px]:py-20" aria-labelledby="gallery-heading">
              <div className="wrap">
                <SectionHead
                  kicker="Escena"
                  title="Galería"
                  headingId="gallery-heading"
                  linkTo="/cultura"
                  linkLabel="Ver galería completa"
                />
                {gallery.loading ? (
                  <Skeleton className="h-[264vw] rounded-none min-[721px]:h-[57vw]" />
                ) : gallery.error ? (
                  <ErrorState description="No se pudo cargar la galería." />
                ) : (
                  <Gallery fotos={galeriaList} mosaic />
                )}
              </div>
            </section>
          )}

          <section className={SECTION} aria-labelledby="community-heading">
            <h2 className="sr-only" id="community-heading">
              Comunidad
            </h2>
            <CommunityStats />
          </section>

          <ContactForm />
        </Fragment>
      ) : (
        <section key="feed-pending" className={SECTION}>
          <SectionHead kicker="Noticias" title="Últimas noticias" linkTo="/noticias" linkLabel="Ver todas las noticias" />
          <NewsMosaicSkeleton />
        </section>
      )}
    </>
  );
}

export default MainPage;
