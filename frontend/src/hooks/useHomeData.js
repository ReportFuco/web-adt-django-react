import { useQuery } from "@tanstack/react-query";
import { qk } from "../queries/keys";
import { getYoutubeId } from "../utils/youtube";
import { queryClient } from "../lib/queryClient";
import { fetchAnuncios, fetchEventos, fetchEntrevistas, fetchGaleria, fetchNoticias } from "../queries/fetchers";

const AD_LOCATIONS = {
  betweenNewsEvents: "home_between_news_events",
  betweenEventsInterviews: "home_between_events_interviews",
  afterInterviews: "home_after_interviews",
};

// Etiquetas que no dicen de qué trata la nota.
const GENERIC_TAGS = new Set(["noticias", "entrevistas", "adictos al techno"]);

function countTopics(noticias) {
  const totals = new Map();
  for (const { tags } of noticias) {
    for (const { nombre } of tags ?? []) {
      if (!GENERIC_TAGS.has(nombre.toLowerCase())) totals.set(nombre, (totals.get(nombre) ?? 0) + 1);
    }
  }
  return [...totals].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total);
}

/** Videos incrustados en noticias y entrevistas, del más nuevo al más antiguo y sin repetir. */
function collectVideos(noticias, entrevistas) {
  const candidates = [
    ...noticias.map((n) => ({ ...n, href: `/noticias/${n.id}/${n.slug}` })),
    ...entrevistas.map((e) => ({ ...e, titulo: e.artista, href: `/entrevistas/${e.slug}` })),
  ].sort((a, b) => new Date(b.fecha_publicacion) - new Date(a.fecha_publicacion));

  const seen = new Set();
  return candidates.flatMap(({ contenido, titulo, href }) => {
    const youtubeId = getYoutubeId(contenido);
    if (!youtubeId || seen.has(youtubeId)) return [];
    seen.add(youtubeId);
    return [{ youtubeId, titulo, href }];
  });
}

/** Hasta dos fotos por nota, para que el mosaico no sea de un solo evento. */
function pickVariedPhotos(fotos) {
  const perContent = new Map();
  return fotos.filter(({ tipo, contenido_id: id }) => {
    const key = `${tipo}-${id}`;
    perContent.set(key, (perContent.get(key) ?? 0) + 1);
    return perContent.get(key) <= 2;
  });
}

const toGroup = ({ isLoading, data, error }) => ({
  loading: isLoading,
  data: data ?? null,
  error: error ?? null,
});

async function fetchHeroNews() {
  const [destacadasRes, allNoticiasRes] = await Promise.all([
    fetchNoticias({ destacado: true }),
    // Misma consulta que los titulares del Header: se pide una sola vez.
    queryClient.fetchQuery({ queryKey: qk.noticias.list(), queryFn: () => fetchNoticias() }),
  ]);

  const destacadas = destacadasRes.results;
  const fillerNoticias = allNoticiasRes.results.filter(
    (noticia) => !destacadas.some((destacada) => destacada.id === noticia.id)
  );
  const heroPool = [...destacadas, ...fillerNoticias].slice(0, 5);
  const [, ...heroSupportSource] = heroPool;
  const heroSupportItems = heroSupportSource.map((noticia) => ({
    id: noticia.id,
    href: `/noticias/${noticia.id}/${noticia.slug}`,
    titulo: noticia.titulo,
    imagen: noticia.imagen,
    tag: "Noticias",
  }));

  const heroIds = new Set(heroPool.map((noticia) => noticia.id));
  const newsListItems = allNoticiasRes.results
    .filter((noticia) => !heroIds.has(noticia.id))
    .slice(0, 7);
  const masLeidas = [...allNoticiasRes.results].sort((a, b) => b.vistas - a.vistas).slice(0, 5);

  return {
    heroSlides: heroPool,
    heroSupportItems,
    newsListItems,
    masLeidas,
    temas: countTopics(allNoticiasRes.results),
    noticias: allNoticiasRes.results,
  };
}

async function fetchHomeAds() {
  const [adsA, adsB, adsC] = await Promise.all([
    fetchAnuncios(AD_LOCATIONS.betweenNewsEvents),
    fetchAnuncios(AD_LOCATIONS.betweenEventsInterviews),
    fetchAnuncios(AD_LOCATIONS.afterInterviews),
  ]);
  return {
    betweenNewsEvents: adsA.results[0] || null,
    betweenEventsInterviews: adsB.results[0] || null,
    afterInterviews: adsC.results[0] || null,
  };
}

/**
 * Carga los datos del home por módulo independiente (Fase 7 —
 * PLAN-FASE7-POLISH.md §C), ahora sobre React Query (PLAN-TANSTACK-QUERY.md
 * F2): cada grupo es un useQuery propio que resuelve su {loading, data,
 * error} sin esperar al resto, para que MainPage sustituya solo el skeleton
 * de ese grupo. `heroNews` cubre hero + apoyo + lista de noticias porque las
 * tres vistas se arman a partir de las mismas dos llamadas (destacadas +
 * todas las noticias) sin duplicar historias entre ellas.
 */
function useHomeData() {
  const heroNewsQuery = useQuery({ queryKey: qk.home.heroNews(), queryFn: fetchHeroNews });

  const eventsQuery = useQuery({
    queryKey: qk.eventos.list({ proximos: true }),
    queryFn: () => fetchEventos({ proximos: true }),
    select: (data) => data.results,
  });

  // Solo si no hay fechas próximas: el home muestra las últimas que hubo.
  const pastEventsQuery = useQuery({
    queryKey: qk.eventos.list(),
    queryFn: () => fetchEventos(),
    enabled: eventsQuery.data?.length === 0,
    select: (data) => data.results.slice(0, 4),
  });

  const interviewsQuery = useQuery({
    queryKey: qk.entrevistas.list(),
    queryFn: () => fetchEntrevistas(),
    select: (data) => data.results,
  });

  const galleryQuery = useQuery({
    queryKey: qk.galeria({ limit: 24 }),
    queryFn: () => fetchGaleria({ limit: 24 }),
    select: (data) => pickVariedPhotos(data.results),
  });

  const adsQuery = useQuery({ queryKey: qk.home.ads(), queryFn: fetchHomeAds });

  const videos = collectVideos(heroNewsQuery.data?.noticias ?? [], interviewsQuery.data ?? []);

  return {
    videos,
    heroNews: toGroup(heroNewsQuery),
    events: toGroup(eventsQuery),
    pastEvents: toGroup(pastEventsQuery),
    interviews: toGroup(interviewsQuery),
    gallery: toGroup(galleryQuery),
    ads: toGroup(adsQuery),
  };
}

export default useHomeData;
