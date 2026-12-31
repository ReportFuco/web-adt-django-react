import { useEffect, useRef, useState } from "react";

/**
 * Detecta si un elemento entró al viewport, una sola vez (Fase 7 §D.2 —
 * reveal de contenedores principales del home). Si `IntersectionObserver`
 * no existe, el contenido queda visible de inmediato: este hook solo anima
 * la entrada, nunca debe ser la razón por la que algo no se muestra. Por eso
 * basta con que asome: un porcentaje deja oculta una lista más alta que la
 * pantalla (pasaba en /noticias en teléfono).
 */
function useInViewOnce() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, inView];
}

export default useInViewOnce;
