import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import Seo from "../../components/common/Seo";
import TagFilterRow from "../../components/ui/TagFilterRow";
import PaginationControls from "../../components/ui/PaginationControls";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import InterviewWall, { InterviewLead, InterviewPageSkeleton } from "../../components/interviews/InterviewWall";
import { qk } from "../../queries/keys";
import { fetchEntrevistas } from "../../queries/fetchers";
import { contarTemas } from "../../utils/temas";

function InterviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tag = searchParams.get("tag");
  const page = Number(searchParams.get("page")) || 1;

  const listado = (filtro) => ({
    queryKey: qk.entrevistas.list(filtro),
    queryFn: () => fetchEntrevistas(filtro),
  });
  const { data, isPending, isError, isPlaceholderData } = useQuery({
    ...listado({ tag: tag || undefined, page }),
    placeholderData: keepPreviousData,
  });
  // Solo se ofrecen etiquetas que llevan a alguna entrevista.
  const { data: todas } = useQuery(listado({ tag: undefined, page: 1 }));
  const temas = contarTemas(todas?.results ?? []).map(({ nombre }) => ({ id: nombre, nombre }));

  const updateParams = (next) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([key, value]) => {
      if (value === null || value === undefined) params.delete(key);
      else params.set(key, value);
    });
    setSearchParams(params);
  };

  const [portada, ...resto] = data?.results ?? [];

  return (
    <>
      <Seo
        title="Entrevistas de techno y cultura electrónica | Adictos al Techno"
        description="Conversaciones con DJs, productores, artistas y protagonistas de la cultura techno en Chile y el circuito internacional."
        canonical="https://adictosaltechno.com/entrevistas"
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Entrevistas de techno y cultura electrónica",
          url: "https://adictosaltechno.com/entrevistas",
          inLanguage: "es-CL",
        }}
      />

      <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 pb-6 pt-10 min-[641px]:pt-14">
        <h1 className="m-0! text-[clamp(1.75rem,3vw,2.75rem)]">Voces de la escena</h1>
        <p className="m-0! max-w-[60ch] text-text-soft">
          Conversaciones con quienes hacen, tocan y empujan el techno en Chile y afuera.
        </p>
      </div>

      {(temas.length > 1 || tag) && (
        <div className="wrap">
          <TagFilterRow tags={temas} activeTag={tag} onSelect={(nextTag) => updateParams({ tag: nextTag, page: null })} />
        </div>
      )}

      {isPending ? (
        <InterviewPageSkeleton />
      ) : isError ? (
        <div className="wrap pb-16">
          <ErrorState description="No se pudieron cargar las entrevistas." />
        </div>
      ) : portada ? (
        <div aria-busy={isPlaceholderData} className="pb-16">
          <InterviewLead entrevista={portada} />
          <div className="wrap pt-2 min-[561px]:pt-4">
            <InterviewWall entrevistas={resto} />
            <PaginationControls
              page={page}
              hasPrevious={Boolean(data.previous)}
              hasNext={Boolean(data.next)}
              onPrevious={() => updateParams({ page: page - 1 })}
              onNext={() => updateParams({ page: page + 1 })}
            />
          </div>
        </div>
      ) : (
        <div className="wrap pb-16">
          <EmptyState description={tag ? `No hay entrevistas con la etiqueta "${tag}".` : "Todavía no hay entrevistas publicadas."} />
        </div>
      )}
    </>
  );
}

export default InterviewPage;
