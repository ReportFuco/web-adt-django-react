import Skeleton from "../ui/Skeleton";

/**
 * Forma de HeroSupport.jsx mientras heroNews está loading (Fase 7): 2 filas
 * visibles en mobile, 4 desde sm — igual que la disposición real.
 */
function HeroSupportSkeleton() {
  return (
    <aside
      role="status"
      aria-busy="true"
      aria-label="Cargando enlaces de apoyo a la historia principal"
      className="wrap pt-8 pb-12"
    >
      <span className="sr-only">Cargando…</span>
      <div className="border-b border-line pb-3">
        <Skeleton className="my-1 h-3 w-28" />
      </div>
      <div className="grid min-[640px]:grid-cols-2 min-[640px]:gap-x-6 min-[1101px]:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className={`flex items-start gap-4 border-b border-line py-4 sm:flex sm:min-h-[150px] ${
              index < 2 ? "flex" : "hidden"
            }`}
          >
            <Skeleton className="h-6 w-6 shrink-0" />
            <Skeleton className="aspect-square w-12 shrink-0 sm:w-16" />
            <div className="min-h-[106px] min-w-0 flex-1">
              <Skeleton className="mb-2 h-4 w-full" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

export default HeroSupportSkeleton;
