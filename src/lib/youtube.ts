const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

export function getYouTubeVideoId(source: string | null | undefined) {
  if (!source) return null;

  try {
    const url = new URL(source);
    const host = url.hostname.toLowerCase();
    if (!YOUTUBE_HOSTS.has(host)) return null;

    const segments = url.pathname.split("/").filter(Boolean);
    const id = host === "youtu.be"
      ? segments[0]
      : url.searchParams.get("v") ?? (segments[0] === "embed" || segments[0] === "shorts" || segments[0] === "live" ? segments[1] : null);

    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function getExternalCreator(tags: string[] | null | undefined) {
  const sourceTag = tags?.find((tag) => tag.startsWith("source:"));
  return sourceTag?.slice("source:".length).trim() || null;
}

export function getYouTubeThumbnail(source: string | null | undefined) {
  const id = getYouTubeVideoId(source);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}