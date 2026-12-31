import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, Moon, Search, Sun, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "../../context/AuthContext";
import { franjaMensaje, getNoticias, trackFranjaClick } from "../../services/api";
import Logo from "../ui/Logo";
import Ticker from "../ui/Ticker";
import { ICONS_BY_RED } from "../ui/SocialIcons";
import useRedesSociales from "../../hooks/useRedesSociales";

const NAV_ITEMS = [
  { label: "Noticias", to: "/noticias" },
  { label: "Eventos", to: "/eventos" },
  { label: "Entrevistas", to: "/entrevistas" },
  { label: "Cultura", to: "/cultura" },
];

// Mantiene la barra de estado/URL de Safari (iOS) y el color detrás del
// overscroll en sync con el tema activo — sin esto quedan fijos en los
// valores estáticos de index.html (dark), y en tema claro el status bar
// "black-translucent" pinta íconos blancos sobre fondo blanco (invisibles).
function syncAppleMeta(theme) {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--adt-bg").trim();
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta && bg) themeColorMeta.setAttribute("content", bg);

  const statusBarMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (statusBarMeta) statusBarMeta.setAttribute("content", theme === "dark" ? "black-translucent" : "default");
}

function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem("adt-theme") || "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("adt-theme", theme);
    syncAppleMeta(theme);
  }, [theme]);

  return [theme, () => setTheme((prev) => (prev === "dark" ? "light" : "dark"))];
}

// Celda del header: ocupa todo el alto y se separa con una línea, como los
// bloques del logo. Activa = bloque sólido invertido.
const CELL =
  "flex items-center justify-center border-l border-line text-text transition-colors duration-[var(--adt-dur-fast)] hover:bg-surface-raised focus-visible:outline-offset-[-4px]!";
const ICON_CELL = cn(CELL, "w-12 min-[861px]:w-14");

// Header levemente transparente en el tope de la página; sólido apenas se
// hace scroll.
function useAtTop() {
  const [atTop, setAtTop] = useState(() => (typeof window === "undefined" ? true : window.scrollY <= 4));

  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY <= 4);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return atTop;
}

function useTickerItems() {
  const [items, setItems] = useState([]);
  const [franja, setFranja] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [franjaRes, noticiasRes] = await Promise.all([
        franjaMensaje().catch(() => null),
        getNoticias(),
      ]);
      if (cancelled) return;

      setFranja(franjaRes || null);
      const headlineItems = (noticiasRes.results || []).slice(0, 4).map((noticia) => ({
        id: `noticia-${noticia.id}`,
        label: noticia.titulo,
        href: `/noticias/${noticia.id}/${noticia.slug}`,
      }));

      const franjaItem = franjaRes?.contenido
        ? [{ id: `franja-${franjaRes.id}`, label: franjaRes.contenido, href: franjaRes.url || undefined, franjaId: franjaRes.id }]
        : [];

      setItems([...franjaItem, ...headlineItems]);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleItemClick = useCallback(
    (item) => {
      if (item.franjaId) trackFranjaClick(item.franjaId);
    },
    []
  );

  return { items, loading, handleItemClick, franja };
}

function useMobileNav() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const toggleRef = useRef(null);
  const location = useLocation();

  const close = useCallback(() => {
    setOpen(false);
    toggleRef.current?.focus();
  }, []);

  // Cierra al navegar (DESIGN §9.4).
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Cierra al cruzar el breakpoint de escritorio y con Escape; bloquea scroll
  // y gestiona el foco mientras el panel está abierto.
  useEffect(() => {
    if (!open) return undefined;

    const mql = window.matchMedia("(min-width: 860px)");
    const handleResize = (event) => {
      if (event.matches) setOpen(false);
    };
    mql.addEventListener("change", handleResize);

    const handleKeydown = (event) => {
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeydown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector("a, button")?.focus();

    return () => {
      mql.removeEventListener("change", handleResize);
      document.removeEventListener("keydown", handleKeydown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, close]);

  return { open, setOpen, close, panelRef, toggleRef };
}

const MOBILE_NAV_TRANSITION_MS = 250;

// Mantiene el panel montado durante la transición de salida (`entered`
// controla el estado visual; `mounted` controla el DOM) — sin esto,
// `mobileNav.open && (...)` desmonta el panel de inmediato y no hay nada
// que animar al cerrar. El `requestAnimationFrame` en la apertura asegura
// que el navegador pinte primero el estado "cerrado" antes de pasar a
// "abierto", para que la transición de entrada también se vea.
function useMountTransition(isOpen, duration = MOBILE_NAV_TRANSITION_MS) {
  const [mounted, setMounted] = useState(isOpen);
  const [entered, setEntered] = useState(isOpen);

  useEffect(() => {
    let raf;
    let timeout;
    if (isOpen) {
      setMounted(true);
      raf = requestAnimationFrame(() => setEntered(true));
    } else {
      setEntered(false);
      timeout = setTimeout(() => setMounted(false), duration);
    }
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
    };
  }, [isOpen, duration]);

  return { mounted, entered };
}

function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  const toggleRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // El foco vuelve a la lupa, que se monta recién al cerrar.
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => toggleRef.current?.focus());
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    navigate(`/buscar?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
    setQuery("");
  };

  if (!open) {
    return (
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buscar en el sitio"
        className={ICON_CELL}
      >
        <Search className="h-[19px] w-[19px]" strokeWidth={2} />
      </button>
    );
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      onKeyDown={(event) => event.key === "Escape" && close()}
      className="absolute inset-y-0 left-0 right-0 z-10 flex items-stretch border-x border-line bg-bg sm:left-auto sm:w-[420px]"
    >
      <label htmlFor="header-search-input" className="sr-only">
        Buscar noticias, eventos y entrevistas
      </label>
      <input
        id="header-search-input"
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar…"
        className="min-w-0 flex-1 bg-transparent px-5 text-base text-text placeholder:text-text-muted focus-visible:outline-offset-[-4px]!"
      />
      <button
        type="button"
        onClick={close}
        aria-label="Cerrar búsqueda"
        className={cn(ICON_CELL, "shrink-0")}
      >
        <X className="h-[18px] w-[18px]" strokeWidth={2} />
      </button>
    </form>
  );
}

function AccountControl() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <Link
        to="/login"
        aria-label="Ingresar a tu cuenta"
        className={cn(CELL, "w-12 gap-2 text-sm font-bold min-[861px]:w-14 min-[861px]:border-r min-[1101px]:w-auto min-[1101px]:px-5")}
      >
        <User className="h-[18px] w-[18px]" strokeWidth={2} />
        <span className="hidden min-[1101px]:inline">Ingresar</span>
      </Link>
    );
  }

  return (
    <div className="relative flex min-[861px]:border-r min-[861px]:border-line">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Cuenta de ${user.username}`}
        className={ICON_CELL}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-adt bg-text text-xs font-bold text-bg">
          {user.username?.charAt(0).toUpperCase()}
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full min-w-[160px] border border-line bg-surface py-2 shadow-lg"
        >
          <p className="truncate px-4 py-1 text-xs uppercase tracking-[0.06em] text-text-muted">{user.username}</p>
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              await logout();
              setOpen(false);
              navigate("/");
            }}
            className="w-full px-4 py-2 text-left text-sm font-semibold uppercase tracking-[0.04em] hover:bg-surface-raised hover:text-signal"
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}

function Header() {
  const [theme, toggleTheme] = useTheme();
  const { items: tickerItems, loading: tickerLoading, handleItemClick } = useTickerItems();
  const mobileNav = useMobileNav();
  const { redes } = useRedesSociales();
  const atTop = useAtTop();
  const { mounted: mobileNavMounted, entered: mobileNavEntered } = useMountTransition(mobileNav.open);

  const navLinkClass = ({ isActive }) =>
    cn(CELL, "px-5 text-sm font-bold last:border-r min-[1101px]:px-6", isActive && "bg-text text-bg hover:bg-text");

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-line transition-colors duration-[var(--adt-dur-fast)]",
        atTop ? "bg-bg/90" : "bg-bg"
      )}
    >
      {/* Alto constante: cambiar el padding al hacer scroll movía toda la página. */}
      <div className="wrap">
        <div className="relative flex h-16 items-stretch justify-between min-[861px]:h-[72px]">
          <div className="flex min-w-0 items-stretch">
            <Link
              to="/"
              aria-label="Adictos al Techno, inicio"
              className="flex shrink-0 items-center gap-3 pr-4 focus-visible:outline-offset-[-4px]! min-[861px]:pr-6"
            >
              <Logo className="h-10 w-auto min-[861px]:h-11" />
              <span className="font-display text-[0.9375rem] font-extrabold uppercase leading-none max-[359px]:sr-only">
                Adictos
                <br />
                al Techno
              </span>
            </Link>

            <nav aria-label="Navegación principal" className="hidden items-stretch min-[861px]:flex">
              {NAV_ITEMS.map((item) => (
                <NavLink key={item.to} to={item.to} className={navLinkClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-stretch">
            <div
              aria-label="Redes sociales de Adictos al Techno"
              className="hidden items-center gap-0.5 pr-3 min-[1241px]:flex"
            >
              {redes.map(({ id, red, label, url }) => {
                const Icon = ICONS_BY_RED[red];
                return (
                  <a
                    key={id}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-adt text-text-soft transition-colors duration-[var(--adt-dur-fast)] hover:bg-surface-raised hover:text-signal"
                  >
                    <Icon width={17} height={17} />
                  </a>
                );
              })}
            </div>
            <HeaderSearch />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              aria-pressed={theme === "light"}
              className={ICON_CELL}
            >
              {theme === "dark" ? <Sun className="h-[19px] w-[19px]" strokeWidth={2} /> : <Moon className="h-[19px] w-[19px]" strokeWidth={2} />}
            </button>

            <AccountControl />

            <button
              ref={mobileNav.toggleRef}
              type="button"
              onClick={() => mobileNav.setOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={mobileNav.open}
              aria-controls="mobile-nav"
              className={cn(ICON_CELL, "border-r min-[861px]:hidden")}
            >
              <Menu className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>

      <Ticker items={tickerItems} loading={tickerLoading} onItemClick={handleItemClick} />

      {mobileNavMounted && (
        <div
          id="mobile-nav"
          ref={mobileNav.panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          className={cn(
            "fixed inset-0 z-50 flex flex-col bg-bg transition-[opacity,transform] duration-[250ms] ease-[var(--adt-ease-standard)] min-[861px]:hidden",
            mobileNavEntered ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
          )}
        >
          <div className="wrap flex h-16 shrink-0 items-stretch justify-between">
            <span className="flex items-center">
              <Logo className="h-10 w-auto" />
            </span>
            <button
              type="button"
              onClick={mobileNav.close}
              aria-label="Cerrar menú"
              className={cn(ICON_CELL, "border-r")}
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
          <nav aria-label="Navegación principal" className="flex flex-1 flex-col overflow-y-auto border-t border-line">
            {NAV_ITEMS.map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                style={{ transitionDelay: mobileNavEntered ? `${80 + index * 45}ms` : undefined }}
                className={({ isActive }) =>
                  cn(
                    "adt-reveal border-b border-line px-4 py-5 text-2xl font-extrabold uppercase leading-none focus-visible:outline-offset-[-4px]!",
                    mobileNavEntered && "is-visible",
                    isActive && "bg-text text-bg"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="wrap flex items-center gap-2 border-t border-line py-4">
            {redes.map(({ id, red, label, url }) => {
              const Icon = ICONS_BY_RED[red];
              return (
                <a
                  key={id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-11 w-11 items-center justify-center rounded-adt border border-line text-text-soft hover:border-signal hover:text-signal"
                >
                  <Icon width={17} height={17} />
                </a>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}

export default Header;
