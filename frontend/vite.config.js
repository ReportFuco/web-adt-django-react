import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Conecta con la API y, en la portada, pide las noticias mientras baja el
 * JavaScript. Las URLs deben ser idénticas a las de useHomeData para que el
 * navegador reutilice la respuesta.
 */
function preloadApi(mode) {
  const { VITE_API_URL } = loadEnv(mode, __dirname);
  const base = (VITE_API_URL?.trim() || "https://api.adictosaltechno.com/api/").replace(/\/?$/, "/");
  const urls = [`${base}noticias/`, `${base}noticias/?destacado=true`];

  return {
    name: "preload-api",
    transformIndexHtml: () => [
      ...(base.startsWith("http")
        ? [{ tag: "link", attrs: { rel: "preconnect", href: new URL(base).origin, crossorigin: true }, injectTo: "head-prepend" }]
        : []),
      {
        tag: "script",
        children: `if(location.pathname==="/")${JSON.stringify(urls)}.forEach(function(u){var l=document.createElement("link");l.rel="preload";l.as="fetch";l.crossOrigin="anonymous";l.href=u;document.head.appendChild(l)})`,
        injectTo: "head-prepend",
      },
    ],
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), preloadApi(mode)],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
