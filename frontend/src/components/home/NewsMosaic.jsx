import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import PosterCard from "./PosterCard";
import Media from "../ui/Media";
import Skeleton from "../ui/Skeleton";
import { formatShortDate } from "../../utils/formatDate";
import { usePrefetchDetail } from "../../queries/usePrefetchDetail";

const hrefOf = (noticia) => `/noticias/${noticia.id}/${noticia.slug}`;

/** Últimas noticias del home (DESIGN.md §9.6): una grande, seis tarjetas y el ranking de más leídas. */
function NewsMosaic({ noticias, masLeidas }) {
  const { prefetchNoticia } = usePrefetchDetail();
  if (!noticias?.length) return null;
  const [principal, ...resto] = noticias;

  return (
    <div className="grid gap-x-8 gap-y-4 min-[1001px]:grid-cols-[1fr_320px]">
      <Link to={hrefOf(principal)} className="mov-afiche group relative block overflow-hidden">
        <Media
          ratio="169"
          src={principal.imagen}
          alt=""
          zoom
          className="max-[640px]:aspect-[4/5] min-[1001px]:aspect-auto min-[1001px]:h-full"
        />
        <span className="absolute inset-0 z-[1] flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/40 to-transparent p-5 text-on-photo min-[641px]:p-8">
          <span className="titulo-afiche max-w-[26ch] text-balance text-[clamp(2rem,4.2vw,3.75rem)]">
            {principal.titulo}
          </span>
          <span className="mt-3 text-xs font-semibold text-on-photo/80">
            {formatShortDate(principal.fecha_publicacion)}
          </span>
        </span>
      </Link>

      {masLeidas.length > 0 && (
        <aside aria-labelledby="mas-leidas" className="min-w-0 py-4 min-[1001px]:flex min-[1001px]:flex-col min-[1001px]:py-0">
          <h3 id="mas-leidas" className="m-0! mb-4! text-lg">
            Lo más leído
          </h3>
          {/* Bajo 1001px es una fila que se desliza y llega al borde de la pantalla; después, columna junto a la foto. */}
          <ol className="-mx-4 flex snap-x scroll-px-4 gap-5 overflow-x-auto px-4 [scrollbar-width:none] min-[641px]:-mx-6 min-[641px]:scroll-px-6 min-[641px]:px-6 min-[1001px]:mx-0 min-[1001px]:flex-1 min-[1001px]:flex-col min-[1001px]:justify-between min-[1001px]:gap-4 min-[1001px]:overflow-visible min-[1001px]:px-0 [&::-webkit-scrollbar]:hidden">
            {masLeidas.map((noticia, index) => (
              <li key={noticia.id} className="w-[76vw] max-w-[320px] shrink-0 snap-start min-[1001px]:w-auto min-[1001px]:max-w-none">
                <Link
                  to={hrefOf(noticia)}
                  onMouseEnter={() => prefetchNoticia(noticia.slug)}
                  onFocus={() => prefetchNoticia(noticia.slug)}
                  className="group flex items-center gap-4 focus-visible:outline-offset-[-2px]!"
                >
                  <span className="relative w-24 shrink-0">
                    <Media ratio="11" src={noticia.imagen} alt="" zoom />
                    <span
                      aria-hidden="true"
                      className="titulo-afiche absolute bottom-0 left-0 z-[1] bg-black px-2 pb-1 pt-1.5 text-2xl leading-none text-on-photo"
                    >
                      {index + 1}
                    </span>
                  </span>
                  <span className="line-clamp-4 text-[0.9375rem] font-semibold leading-snug group-hover:underline">
                    {noticia.titulo}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </aside>
      )}

      {resto.length > 0 && (
        <div className="grid grid-cols-2 gap-2 min-[561px]:gap-4 min-[901px]:grid-cols-3 min-[1001px]:col-span-2">
          {resto.map((noticia) => (
            <PosterCard
              key={noticia.id}
              to={hrefOf(noticia)}
              image={noticia.imagen}
              label={formatShortDate(noticia.fecha_publicacion)}
              title={noticia.titulo}
              onPrefetch={() => prefetchNoticia(noticia.slug)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const noticiasShape = PropTypes.arrayOf(
  PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    slug: PropTypes.string.isRequired,
    titulo: PropTypes.string.isRequired,
    imagen: PropTypes.string,
    fecha_publicacion: PropTypes.string,
  }),
);

NewsMosaic.propTypes = {
  noticias: noticiasShape,
  masLeidas: noticiasShape.isRequired,
};

export function NewsMosaicSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid gap-x-8 gap-y-10 min-[1001px]:grid-cols-[1fr_320px]">
      <span className="sr-only">Cargando noticias…</span>
      <Skeleton className="aspect-[4/5] w-full rounded-none min-[641px]:aspect-video" />
      <Skeleton className="hidden rounded-none min-[1001px]:block" />
    </div>
  );
}

export default NewsMosaic;
