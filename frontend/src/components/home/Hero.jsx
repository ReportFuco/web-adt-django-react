import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import LinkGlyph from "../ui/LinkGlyph";
import Cta from "../ui/Cta";
import Foto from "../ui/Foto";
import { MetaRow, MetaItem } from "../ui/MetaRow";
import { formatShortDate } from "../../utils/formatDate";
import { excerpt, readingTimeMinutes } from "../../utils/textExcerpt";

const AUTOPLAY_MS = 7000;

const noticiaShape = PropTypes.shape({
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  slug: PropTypes.string.isRequired,
  titulo: PropTypes.string.isRequired,
  contenido: PropTypes.string,
  imagen: PropTypes.string,
  fecha_publicacion: PropTypes.string,
});

/** Una foto del carrusel; solo monta el <img> si `primed` (ver Hero). */
function HeroSlide({ noticia, active, primed }) {
  const href = `/noticias/${noticia.id}/${noticia.slug}`;
  const dek = noticia.contenido ? excerpt(noticia.contenido, 180) : "";
  const minutes = noticia.contenido ? readingTimeMinutes(noticia.contenido) : null;

  return (
    <article
      aria-hidden={!active}
      className="hero-slide relative h-full w-full shrink-0 snap-start snap-always"
    >
      {noticia.imagen && primed && (
        <Foto
          src={noticia.imagen}
          alt=""
          loading="eager"
          fetchPriority={active ? "high" : "low"}
          decoding="async"
          draggable={false}
          className="hero-foto absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="relative z-[2] flex h-full flex-col justify-end bg-gradient-to-t from-black/90 via-black/55 to-transparent">
        <div className="wrap pb-6 max-[359px]:pb-10 sm:pb-12">
          <span className="mb-2 inline-flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-signal">
            <LinkGlyph size={15} />
            Historia destacada
          </span>
          <h2 className="mb-3 text-balance text-on-photo max-w-[24ch] text-[clamp(1.375rem,6.2vw,2.25rem)] sm:text-[clamp(2.1rem,1.2vw+1.9rem,3.9rem)]">
            <Link to={href} className="block hover:text-signal" tabIndex={active ? 0 : -1}>
              {noticia.titulo}
            </Link>
          </h2>
          {dek && <p className="mb-4 hidden max-w-[52ch] text-[1.0625rem] text-on-photo/82 sm:block">{dek}</p>}
          <MetaRow className="mb-6 text-on-photo/62">
            {minutes && <MetaItem icon={Clock}>{minutes} MIN DE LECTURA</MetaItem>}
            {noticia.fecha_publicacion && (
              <MetaItem icon={Calendar}>{formatShortDate(noticia.fecha_publicacion)}</MetaItem>
            )}
          </MetaRow>
          <Cta
            to={href}
            variant="primary"
            tabIndex={active ? 0 : -1}
            className="w-max bg-[#f3f1eb] text-[#0a0a0a] hover:bg-signal hover:text-on-signal"
          >
            Leer noticia
          </Cta>
        </div>
      </div>
    </article>
  );
}

HeroSlide.propTypes = {
  noticia: noticiaShape.isRequired,
  active: PropTypes.bool.isRequired,
  primed: PropTypes.bool.isRequired,
};

/**
 * Historia principal del home (DESIGN.md §9.5): carrusel de fotos a todo el
 * ancho, por debajo del header (`data-hero-bajo-header`, ver index.css) +
 * velo + overline/título/bajada/CTA sobre la foto. Con una sola historia se
 * comporta como el hero estático original (sin controles ni autoplay). Las
 * historias van en una pista con scroll nativo, así se deslizan con el dedo; la
 * historia actual sale de la posición de esa pista. Cada foto solo se monta en
 * el DOM cuando le toca ser la actual o una vecina (`primed`), para no
 * descargar de entrada todas las fotos del carrusel.
 */
function Hero({ slides }) {
  const count = slides?.length ?? 0;
  const [index, setIndex] = useState(0);
  const [primed, setPrimed] = useState(() => new Set(count ? [0, 1 % count] : []));
  const [paused, setPaused] = useState(false);
  const reducedMotionRef = useRef(false);
  const trackRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = media.matches;
    const onChange = (event) => {
      reducedMotionRef.current = event.matches;
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    setIndex(0);
    trackRef.current?.scrollTo({ left: 0, behavior: "instant" });
    setPrimed(new Set(count ? [0, 1 % count] : []));
  }, [count]);

  useEffect(() => {
    setPrimed((prev) => {
      const needed = [index, (index + 1) % count, Math.max(index - 1, 0)];
      return needed.every((i) => prev.has(i)) ? prev : new Set([...prev, ...needed]);
    });
  }, [index, count]);

  useEffect(() => {
    if (count < 2 || paused || reducedMotionRef.current) return undefined;
    if (typeof document !== "undefined" && document.hidden) return undefined;

    const id = window.setInterval(() => {
      const track = trackRef.current;
      track?.scrollTo({ left: ((index + 1) % count) * track.clientWidth, behavior: "smooth" });
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, paused, index]);

  if (!count) return null;

  const goTo = (next) => {
    const track = trackRef.current;
    track.scrollTo({
      left: (((next % count) + count) % count) * track.clientWidth,
      behavior: reducedMotionRef.current ? "instant" : "smooth",
    });
  };
  const onTrackScroll = ({ currentTarget: track }) => {
    const current = Math.round(track.scrollLeft / track.clientWidth);
    setIndex(Math.min(Math.max(current, 0), count - 1));
  };

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label="Historia principal"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onTouchCancel={() => setPaused(false)}
      data-hero-bajo-header=""
      className="relative h-[clamp(560px,80svh,680px)] overflow-hidden bg-black sm:h-[clamp(600px,calc(100svh-90px),860px)]"
    >
      <div
        ref={trackRef}
        onScroll={onTrackScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((noticia, i) => (
          <HeroSlide key={noticia.id} noticia={noticia} active={i === index} primed={primed.has(i)} />
        ))}
      </div>

      {/* Velo superior: el logo y el menú se leen sobre cualquier foto. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-52 bg-gradient-to-b from-black/70 to-transparent"
      />

      {/* Controles juntos abajo a la derecha: a media altura tapaban el titular. */}
      {count > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[34px] z-[4] max-[359px]:bottom-2 sm:bottom-[52px]">
          <div className="wrap flex items-center justify-end gap-2 *:pointer-events-auto">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Historia anterior"
              className="hidden h-9 w-9 items-center justify-center rounded-adt border border-white/25 bg-black/40 text-white backdrop-blur-sm transition-colors duration-[var(--adt-dur-fast)] hover:bg-black/70 sm:flex"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
            </button>
            <div role="tablist" aria-label="Seleccionar historia" className="flex items-center">
              {slides.map((noticia, i) => (
                <button
                  key={noticia.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Historia ${i + 1} de ${count}: ${noticia.titulo}`}
                  onClick={() => goTo(i)}
                  className="group flex h-6 min-w-6 items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 rounded-full transition-[width,background-color] duration-[var(--adt-dur-fast)] ${
                      i === index ? "w-6 bg-[#f3f1eb]" : "w-1.5 bg-[#f3f1eb]/40 group-hover:bg-[#f3f1eb]/70"
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Historia siguiente"
              className="hidden h-9 w-9 items-center justify-center rounded-adt border border-white/25 bg-black/40 text-white backdrop-blur-sm transition-colors duration-[var(--adt-dur-fast)] hover:bg-black/70 sm:flex"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

Hero.propTypes = {
  slides: PropTypes.arrayOf(noticiaShape),
};

export default Hero;
