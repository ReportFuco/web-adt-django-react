import { useState, useSyncExternalStore } from "react";
import PropTypes from "prop-types";
import { srcSetFoto } from "../../utils/fotos";

const telefono = window.matchMedia("(max-width: 640px)");
const suscribir = (avisar) => {
  telefono.addEventListener("change", avisar);
  return () => telefono.removeEventListener("change", avisar);
};

/**
 * `<img>` que pide la foto en el tamaño que necesita la pantalla. Si un recorte
 * falla, muestra la original.
 */
function Foto({ src, forma, sizes = "(max-width: 640px) 100vw, 33vw", alt = "", ...props }) {
  const [fallida, setFallida] = useState(null);
  const esTelefono = useSyncExternalStore(suscribir, () => telefono.matches);
  const srcSet = fallida === src ? undefined : srcSetFoto(src, forma, esTelefono);

  return (
    <img
      {...props}
      alt={alt}
      sizes={srcSet && sizes}
      srcSet={srcSet}
      src={src}
      onError={srcSet ? () => setFallida(src) : undefined}
    />
  );
}

Foto.propTypes = {
  src: PropTypes.string,
  forma: PropTypes.string,
  sizes: PropTypes.string,
  alt: PropTypes.string,
};

export default Foto;
