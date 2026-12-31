import Skeleton from "../ui/Skeleton";

/** Forma del Hero real (Hero.jsx) mientras heroNews está loading (Fase 7). */
function HeroSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      data-hero-bajo-header=""
      className="flex h-[clamp(560px,80svh,680px)] flex-col justify-end bg-[#121212] sm:h-[clamp(600px,calc(100svh-90px),860px)]"
    >
      <div className="wrap pb-6 max-[359px]:pb-10 sm:pb-12 [&>div]:bg-white/10">
        <span className="sr-only">Cargando historia destacada…</span>
        <Skeleton className="mb-3 h-3 w-32" />
        <Skeleton className="mb-2 h-8 w-full sm:h-12 sm:w-4/5" />
        <Skeleton className="mb-4 hidden h-6 w-2/3 sm:block" />
        <Skeleton className="mb-6 h-3 w-40" />
        <Skeleton className="h-11 w-36" />
      </div>
    </div>
  );
}

export default HeroSkeleton;
