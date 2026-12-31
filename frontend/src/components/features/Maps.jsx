import PropTypes from "prop-types";

/** Mapa de Google con sus colores: en gris no se distinguen calles ni parques. */
function Maps({ consulta }) {
  return (
    <iframe
      loading="lazy"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      src={`https://www.google.com/maps?q=${encodeURIComponent(consulta)}&output=embed`}
      title={`Mapa de ${consulta}`}
      className="m-0! aspect-auto! h-full! w-full border-0"
    />
  );
}

Maps.propTypes = { consulta: PropTypes.string.isRequired };

export default Maps;
