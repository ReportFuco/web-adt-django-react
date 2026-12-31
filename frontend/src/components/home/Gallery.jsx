import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import Media from "../ui/Media";
import useInViewOnce from "../../hooks/useInViewOnce";

const DETAIL_ROUTE = {
  noticia: (item) => `/noticias/${item.contenido_id}/${item.contenido_slug}`,
  evento: (item) => `/eventos/${item.contenido_id}/${item.contenido_slug}`,
  entrevista: (item) => `/entrevistas/${item.contenido_slug}`,
};

// Mosaico del home: 7 fotos que llenan justo 4x3 celdas (2x6 en teléfono).
const MOSAIC_SPANS = ["col-span-2 row-span-2", "", "", "col-span-2", "", "", "col-span-2"];

/**
 * Galería/Escena del home (DESIGN.md §9.6 — `gallery-grid`). Contenido
 * nuevo que hoy no se muestra en ninguna página: fotos agregadas de
 * FotoNoticia/FotoEvento/FotoEntrevista vía `/api/galeria/` (Fase 0).
 * `mosaic` muestra 7 fotos de distinto tamaño en vez de la grilla pareja.
 */
function Gallery({ fotos, mosaic = false }) {
  const [ref, inView] = useInViewOnce();
  if (!fotos?.length) return null;

  return (
    <div
      ref={ref}
      className={
        mosaic
          ? "grid auto-rows-[44vw] grid-cols-2 gap-2 min-[721px]:auto-rows-[clamp(170px,19vw,280px)] min-[721px]:grid-cols-4"
          : "grid grid-cols-3 gap-2 min-[561px]:grid-cols-4 min-[901px]:grid-cols-6"
      }
    >
      {(mosaic ? fotos.slice(0, MOSAIC_SPANS.length) : fotos).map((foto, index) => {
        const buildHref = DETAIL_ROUTE[foto.tipo];
        const alt = foto.titulo || foto.contenido_titulo || "";
        return (
          <div
            key={`${foto.tipo}-${foto.id}`}
            style={{ transitionDelay: inView ? `${Math.min(index, 11) * 50}ms` : undefined }}
            className={cn("adt-reveal", mosaic && MOSAIC_SPANS[index], inView && "is-visible")}
          >
            <Link to={buildHref ? buildHref(foto) : "#"} className={mosaic ? "block h-full" : undefined}>
              <Media
                ratio="11"
                forma={mosaic && MOSAIC_SPANS[index] === "col-span-2" ? "w" : "11"}
                sizes={mosaic ? (MOSAIC_SPANS[index] ? "(max-width: 720px) 100vw, 50vw" : "(max-width: 720px) 50vw, 25vw") : "(max-width: 560px) 33vw, 17vw"}
                src={foto.imagen}
                alt={alt}
                credit={foto.credito}
                zoom={mosaic}
                className={mosaic ? "group aspect-auto h-full [&_img]:object-[50%_20%]" : "rounded-adt"}
              />
            </Link>
          </div>
        );
      })}
    </div>
  );
}

Gallery.propTypes = {
  mosaic: PropTypes.bool,
  fotos: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      tipo: PropTypes.oneOf(["noticia", "evento", "entrevista"]).isRequired,
      imagen: PropTypes.string,
      titulo: PropTypes.string,
      credito: PropTypes.string,
      contenido_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      contenido_slug: PropTypes.string,
      contenido_titulo: PropTypes.string,
    }),
  ),
};

export default Gallery;
