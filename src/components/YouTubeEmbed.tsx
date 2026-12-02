import { useCallback, useEffect, useMemo, useRef } from "react";
import { getYouTubeVideoId } from "@/lib/youtube";

type Props = {
  src: string;
  title: string;
  autoPlay?: boolean;
  isPlaying?: boolean;
  muted?: boolean;
  volume?: number;
  loop?: boolean;
  className?: string;
};

export function YouTubeEmbed({
  src,
  title,
  autoPlay = false,
  isPlaying,
  muted = false,
  volume = 1,
  loop = false,
  className = "",
}: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoId = useMemo(() => getYouTubeVideoId(src), [src]);
  const embedSrc = useMemo(() => {
    if (!videoId) return "";
    const params = new URLSearchParams({
      autoplay: "0",
      controls: "1",
      enablejsapi: "1",
      playsinline: "1",
      rel: "0",
    });
    if (loop) {
      params.set("loop", "1");
      params.set("playlist", videoId);
    }
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
  }, [loop, videoId]);

  const sendCommand = useCallback((func: string, args: unknown[] = []) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "https://www.youtube.com",
    );
  }, []);

  const syncPlayer = useCallback(() => {
    const shouldPlay = isPlaying ?? autoPlay;
    sendCommand(shouldPlay ? "playVideo" : "pauseVideo");
    sendCommand(muted ? "mute" : "unMute");
    sendCommand("setVolume", [Math.round(Math.max(0, Math.min(1, volume)) * 100)]);
  }, [autoPlay, isPlaying, muted, sendCommand, volume]);

  useEffect(() => {
    syncPlayer();
  }, [syncPlayer]);

  if (!videoId) {
    return <div className={className} role="status">Video source unavailable</div>;
  }

  return (
    <iframe
      ref={iframeRef}
      src={embedSrc}
      title={title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      onLoad={syncPlayer}
      className={className}
    />
  );
}