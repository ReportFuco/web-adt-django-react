import { useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ArrowRight, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import SectionHead from "../ui/SectionHead";
import useRedesSociales from "../../hooks/useRedesSociales";

const thumb = (id, size) => `https://i.ytimg.com/vi/${id}/${size}.jpg`;

/**
 * Sets y videos que ya vienen dentro de noticias y entrevistas, más la
 * playlist de Spotify del admin (DESIGN.md §9.6). YouTube se carga recién al
 * tocar play: hasta entonces solo hay una imagen.
 */
function ListenSection({ videos }) {
  const { redes } = useRedesSociales();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const playlistId = redes.find((r) => r.red === "spotify")?.url?.match(/playlist\/(\w+)/)?.[1];
  const video = videos[index];
  if (!video && !playlistId) return null;

  return (
    <section className="bg-bg-soft py-14 min-[641px]:py-20" aria-labelledby="listen-heading">
      <div className="wrap">
        <SectionHead kicker="Música" title="Dale play" headingId="listen-heading" />
        <div className={cn("grid gap-8", video && playlistId && "min-[1001px]:grid-cols-[1fr_360px]")}>
          {video && (
            <div className="min-w-0">
              <div className="relative aspect-video overflow-hidden bg-black">
                {playing ? (
                  <iframe
                    key={video.youtubeId}
                    src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
                    title={video.titulo}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlaying(true)}
                    aria-label={`Reproducir video: ${video.titulo}`}
                    className="group absolute inset-0 h-full w-full focus-visible:outline-offset-[-4px]!"
                  >
                    <img
                      key={video.youtubeId}
                      src={thumb(video.youtubeId, "maxresdefault")}
                      onError={(event) => {
                        const fallback = thumb(video.youtubeId, "hqdefault");
                        if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
                      }}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-white text-black transition-transform duration-[var(--adt-dur-fast)] group-hover:scale-110">
                      <Play className="ml-1 h-8 w-8" fill="currentColor" />
                    </span>
                  </button>
                )}
              </div>
              <Link
                to={video.href}
                className="group mt-4 flex items-start justify-between gap-6 text-lg font-bold leading-snug"
              >
                <span className="group-hover:underline">{video.titulo}</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-text-soft">
                  Leer la nota
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>
              </Link>
              {videos.length > 1 && (
                <ul className="mt-6 grid grid-cols-3 gap-3 min-[641px]:grid-cols-5">
                  {videos.map((item, i) => (
                    <li key={item.youtubeId}>
                      <button
                        type="button"
                        onClick={() => {
                          setIndex(i);
                          setPlaying(false);
                        }}
                        aria-pressed={i === index}
                        aria-label={`Ver video: ${item.titulo}`}
                        className={cn(
                          "block aspect-video w-full overflow-hidden border-2 transition-opacity duration-[var(--adt-dur-fast)]",
                          i === index ? "border-text" : "border-transparent opacity-60 hover:opacity-100",
                        )}
                      >
                        <img
                          src={thumb(item.youtubeId, "mqdefault")}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {playlistId && (
            <iframe
              src={`https://open.spotify.com/embed/playlist/${playlistId}?theme=0`}
              title="Playlist de Adictos al Techno en Spotify"
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              className="h-[420px] w-full rounded-xl min-[1001px]:h-full min-[1001px]:min-h-[480px]"
            />
          )}
        </div>
      </div>
    </section>
  );
}

ListenSection.propTypes = {
  videos: PropTypes.arrayOf(
    PropTypes.shape({
      youtubeId: PropTypes.string.isRequired,
      titulo: PropTypes.string.isRequired,
      href: PropTypes.string.isRequired,
    }),
  ).isRequired,
};

export default ListenSection;
