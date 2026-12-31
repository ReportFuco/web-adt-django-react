import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import Media from "../ui/Media";

/**
 * Tarjeta tipo afiche (DESIGN.md §9.6), con el lenguaje de las publicaciones
 * de Instagram: foto 4/5, etiqueta negra y título angosto sobre la foto.
 */
function PosterCard({ to, image, label, title, detail, onPrefetch }) {
  return (
    <Link
      to={to}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      className="mov-afiche group relative block overflow-hidden focus-visible:outline-offset-[-4px]!"
    >
      <Media ratio="45" src={image} alt="" zoom />
      <span className="absolute inset-0 z-[1] flex flex-col items-center justify-end bg-gradient-to-t from-black via-black/55 via-40% to-transparent to-75% px-2.5 pb-4 text-center min-[561px]:px-4 min-[561px]:pb-6 text-on-photo">
        {label && (
          <span className="mb-2 bg-black px-1.5 py-1 text-[0.6875rem] font-bold min-[561px]:px-2 min-[561px]:text-xs uppercase leading-none">
            {label}
          </span>
        )}
        <span className="titulo-afiche line-clamp-5 text-balance text-[clamp(1.125rem,5vw,1.625rem)] min-[561px]:text-[clamp(1.625rem,2.5vw,2.125rem)] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
          {title}
        </span>
        {detail && (
          <span className="mt-1.5 line-clamp-1 text-xs min-[561px]:text-sm font-medium text-on-photo/85">{detail}</span>
        )}
      </span>
    </Link>
  );
}

PosterCard.propTypes = {
  to: PropTypes.string.isRequired,
  image: PropTypes.string,
  label: PropTypes.node,
  title: PropTypes.string.isRequired,
  detail: PropTypes.string,
  onPrefetch: PropTypes.func,
};

export default PosterCard;
