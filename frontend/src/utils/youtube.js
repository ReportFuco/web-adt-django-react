const YOUTUBE_ID = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|live\/|shorts\/|watch\?(?:[^"'\s<>]*&(?:amp;)?)?v=)|youtu\.be\/)([\w-]{11})(?![\w-])/;

/** Id del primer video de YouTube incrustado o enlazado en un HTML, o null. */
export function getYoutubeId(html) {
  return html?.match(YOUTUBE_ID)?.[1] ?? null;
}
