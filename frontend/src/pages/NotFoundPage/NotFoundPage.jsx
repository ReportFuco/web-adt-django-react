import Seo from "../../components/common/Seo";
import Cta from "../../components/ui/Cta";
import Kicker from "../../components/ui/Kicker";

/** El servidor responde 404 en estas direcciones (backend_django/seo/vistas.py). */
function NotFoundPage() {
  return (
    <>
      <Seo title="Página no encontrada | Adictos al Techno" noindex />
      <section className="wrap flex min-h-[60vh] flex-col items-start justify-center py-16">
        <Kicker>Error 404</Kicker>
        <h1 className="mb-4 text-[clamp(1.75rem,3vw,2.75rem)]">Página no encontrada</h1>
        <p className="mb-8 max-w-[52ch] text-text-soft">
          Esta página no existe o fue retirada. Puedes seguir por las últimas noticias.
        </p>
        <Cta to="/noticias">Ver noticias</Cta>
      </section>
    </>
  );
}

export default NotFoundPage;
