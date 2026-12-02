import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Heart, MessageCircle, Share2, Repeat2, Flame, Play, Volume2, VolumeX, ChevronLeft, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { resolveVideoSrc } from "@/lib/video-url";
import { parseRenditions, pickRendition } from "@/lib/transcode";
import { ShortsComments } from "@/components/ShortsComments";
import { MobileTabBar } from "@/components/MobileTabBar";
import { useMyProfile } from "@/hooks/use-profile";
import { ImaVideoAd } from "@/components/ImaVideoAd";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { getExternalCreator, getYouTubeThumbnail, getYouTubeVideoId } from "@/lib/youtube";


export const Route = createFileRoute("/shorts")({
  component: ShortsPage,
});

type Short = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  video_url: string;
  tags: string[] | null;
  renditions: unknown;
  thumbnail_url: string;
  like_count: number;
  save_count: number;
  view_count: number;
  comment_count: number;
  user_id: string;
  created_at: string;
  profiles: { username: string; display_name: string; avatar_url: string | null; creator_tier: string } | null;
};

const PAGE = 8;
const STORAGE_KEY = "riseup:shorts:active";

// Sponsored placement: one native 9:16 video ad after every 4 organic shorts.
const AD_INTERVAL = 4;

type FeedNode = { kind: "short"; id: string; short: Short } | { kind: "ad"; id: string };

function buildFeed(rows: Short[]): FeedNode[] {
  const out: FeedNode[] = [];
  let organic = 0;
  for (const s of rows) {
    out.push({ kind: "short", id: s.id, short: s });
    organic += 1;
    if (organic % AD_INTERVAL === 0) out.push({ kind: "ad", id: `ad-${organic / AD_INTERVAL}` });
  }
  return out;
}

const SELECT = "id, title, description, category, video_url, renditions, thumbnail_url, tags, like_count, save_count, view_count, comment_count, user_id, created_at, profiles(username, display_name, avatar_url, creator_tier)";


function ShortsPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const { data: myProfile } = useMyProfile();
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [items, setItems] = useState<Short[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const restoredRef = useRef(false);
  const seenIds = useRef<Set<string>>(new Set());
  const itemIdsKey = useMemo(() => items.map(i => i.id).join(","), [items]);
  const feedNodes = useMemo(() => buildFeed(items), [items]);
  const activeIndex = useMemo(() => feedNodes.findIndex(x => x.id === activeId), [feedNodes, activeId]);


  // initial load
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("videos")
        .select(SELECT)
        .eq("status", "active")
        .eq("is_short", true)
        .order("created_at", { ascending: false })
        .limit(PAGE);
      if (!error && data) {
        const rows = data as unknown as Short[];
        rows.forEach(r => seenIds.current.add(r.id));
        setItems(rows);
        setHasMore(rows.length === PAGE);
      }
      setLoading(false);
    })();
  }, []);

  // load next page (older items, cursor = created_at)
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || items.length === 0) return;
    setLoadingMore(true);
    const cursor = items[items.length - 1].created_at;
    const { data, error } = await supabase
      .from("videos")
      .select(SELECT)
      .eq("status", "active")
      .eq("is_short", true)
      .lt("created_at", cursor)
      .order("created_at", { ascending: false })
      .limit(PAGE);
    if (!error && data) {
      const rows = (data as unknown as Short[]).filter(r => !seenIds.current.has(r.id));
      rows.forEach(r => seenIds.current.add(r.id));
      setItems(prev => [...prev, ...rows]);
      setHasMore(rows.length === PAGE);
    }
    setLoadingMore(false);
  }, [loadingMore, hasMore, items]);

  // realtime: prepend new uploads + live counter updates
  useEffect(() => {
    const channel = supabase
      .channel(`shorts-rt-${Math.random().toString(36).slice(2, 9)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "videos" }, async (payload) => {
        const row: any = payload.new;
        if (!row || row.is_short !== true || row.status !== "active" || seenIds.current.has(row.id)) return;
        const { data } = await supabase.from("videos").select(SELECT).eq("id", row.id).maybeSingle();
        if (data) {
          seenIds.current.add(row.id);
          setItems(prev => [data as unknown as Short, ...prev]);
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "videos" }, (payload) => {
        const row: any = payload.new;
        if (!row) return;
        setItems(prev => {
          let changed = false;
          const next = prev.map(s => {
            if (s.id !== row.id) return s;
            changed = true;
            return { ...s, like_count: row.like_count, save_count: row.save_count, view_count: row.view_count, comment_count: row.comment_count };
          });
          return changed ? next : prev;
        });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles" }, (payload) => {
        const row: any = payload.new;
        if (!row) return;
        setItems(prev => {
          let changed = false;
          const next = prev.map(s => {
            if (s.user_id !== row.id || !s.profiles) return s;
            changed = true;
            return { ...s, profiles: { ...s.profiles, username: row.username, display_name: row.display_name, avatar_url: row.avatar_url, creator_tier: row.creator_tier } };
          });
          return changed ? next : prev;
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // restore active item once items load
  useEffect(() => {
    if (restoredRef.current || items.length === 0) return;
    const saved = typeof window !== "undefined" ? sessionStorage.getItem(STORAGE_KEY) : null;
    const target = saved && items.find(i => i.id === saved) ? saved : items[0].id;
    setActiveId(target);
    // scroll without smooth on restore
    requestAnimationFrame(() => {
      const el = itemRefs.current.get(target);
      if (el && scrollerRef.current) {
        scrollerRef.current.scrollTo({ top: el.offsetTop, behavior: "auto" });
      }
    });
    restoredRef.current = true;
  }, [items]);

  // persist active id
  useEffect(() => {
    if (activeId) sessionStorage.setItem(STORAGE_KEY, activeId);
  }, [activeId]);

  // load more when active is near the end
  useEffect(() => {
    if (!activeId || items.length === 0) return;
    const idx = items.findIndex(i => i.id === activeId);
    if (idx >= 0 && idx >= items.length - 3) loadMore();
  }, [activeId, items, loadMore]);

  const registerRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  }, []);

  // My likes for the currently loaded shorts (drives filled heart + toggle behavior)
  const [myLikes, setMyLikes] = useState<Set<string>>(new Set());
  const [shareCounts, setShareCounts] = useState<Record<string, number>>({});
  const [commentsOpenFor, setCommentsOpenFor] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !itemIdsKey) return;
    const ids = itemIdsKey.split(",").filter(Boolean);
    (async () => {
      const { data } = await supabase.from("video_likes").select("video_id").eq("user_id", user.id).in("video_id", ids);
      if (data) setMyLikes(prev => {
        const next = new Set(prev);
        data.forEach((r: any) => next.add(r.video_id));
        return next;
      });
    })();
  }, [user?.id, itemIdsKey]);

  const handleVisible = useCallback((id: string) => {
    setActiveId(prev => prev === id ? prev : id);
  }, []);

  const toggleLike = useCallback(async (videoId: string) => {
    if (!user) return toast.error("Sign in to like");
    const liked = myLikes.has(videoId);
    // optimistic UI
    setMyLikes(prev => {
      const next = new Set(prev);
      liked ? next.delete(videoId) : next.add(videoId);
      return next;
    });
    setItems(prev => prev.map(s => s.id === videoId ? { ...s, like_count: Math.max(0, (s.like_count ?? 0) + (liked ? -1 : 1)) } : s));
    if (liked) {
      const { error } = await supabase.from("video_likes").delete().eq("video_id", videoId).eq("user_id", user.id);
      if (error) toast.error(error.message);
    } else {
      const { error } = await supabase.from("video_likes").insert({ video_id: videoId, user_id: user.id });
      if (error && !error.message.includes("duplicate")) toast.error(error.message);
    }
  }, [user, myLikes]);

  const bumpShare = useCallback((videoId: string) => {
    setShareCounts(prev => ({ ...prev, [videoId]: (prev[videoId] ?? 0) + 1 }));
  }, []);

  if (loading) return <CenterMsg>Loading the arena…</CenterMsg>;
  if (items.length === 0) {
    return (
      <CenterMsg>
        <p className="font-display font-black text-3xl uppercase">No shorts yet</p>
        <p className="text-text-secondary mt-2">Be the first to upload.</p>
        <Link to="/studio/upload" className="btn-primary inline-block mt-6">Upload a short</Link>
      </CenterMsg>
    );
  }

  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      <Link to="/" className="absolute top-4 left-4 z-40 font-display font-black text-lg flex items-center gap-2 text-white">
        <Flame className="w-5 h-5 text-brand-orange" /> RISEUP
      </Link>
      <button
        onClick={() => nav({ to: "/feed" })}
        className="absolute top-14 left-4 z-40 w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-white"
        aria-label="Back to feed"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>
      <div className="absolute top-4 right-4 z-40 group">
        <button
          onClick={() => setMuted(m => !m)}
          className="w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-white"
          aria-label="Toggle mute"
        >
          {muted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
        {/* YouTube-style volume slider on hover */}
        <div className="absolute right-0 top-11 hidden group-hover:flex flex-col items-center bg-black/80 backdrop-blur rounded-full py-3 px-2 w-10">
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setMuted(v === 0);
            }}
            className="h-24 w-1 accent-brand-orange"
            style={{ writingMode: "vertical-lr" as any, WebkitAppearance: "slider-vertical" as any, direction: "rtl" }}
            aria-label="Volume"
          />
        </div>
      </div>
      <button
        onClick={async () => { await supabase.auth.signOut(); nav({ to: "/" }); }}
        className="absolute top-14 right-4 z-40 w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-white"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut className="w-5 h-5" />
      </button>

      <div
        ref={scrollerRef}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory"
        style={{ scrollSnapType: "y mandatory", overscrollBehavior: "contain" }}
      >
        {feedNodes.map((node, i) => {
          const anchor = activeIndex === -1 ? 0 : activeIndex;
          // Mount active + neighbors so the next short is already buffered (no swipe lag).
          const mount = Math.abs(i - anchor) <= 1;
          if (node.kind === "ad") {
            return (
              <SponsoredShort
                key={node.id}
                id={node.id}
                muted={muted}
                volume={volume}
                isActive={activeId === node.id}
                shouldMount={mount}
                onVisible={handleVisible}
                registerRef={registerRef}
              />
            );
          }
          const s = node.short;
          return (
            <ShortItem
              key={s.id}
              short={s}
              muted={muted}
              volume={volume}
              isActive={activeId === s.id}
              shouldMount={mount}
              onVisible={handleVisible}
              signedIn={!!user}
              userId={user?.id ?? null}
              registerRef={registerRef}
              nav={nav}
              liked={myLikes.has(s.id)}
              shareCount={shareCounts[s.id] ?? 0}
              onLike={() => toggleLike(s.id)}
              onShare={() => bumpShare(s.id)}
              onOpenComments={() => setCommentsOpenFor(s.id)}
            />

          );
        })}

        {loadingMore && (
          <div className="h-20 flex items-center justify-center text-white/60 text-sm">Loading more…</div>
        )}
        {!hasMore && (
          <div className="h-20 flex items-center justify-center text-white/40 text-xs uppercase tracking-wider">You're all caught up</div>
        )}
      </div>

      <div className="md:hidden absolute bottom-[4.75rem] left-1/2 -translate-x-1/2 text-[10px] text-white/60 z-40 flex items-center gap-1 pointer-events-none">
        <Play className="w-3 h-3" /> Swipe up for next
      </div>

      {commentsOpenFor && (
        <ShortsComments videoId={commentsOpenFor} onClose={() => setCommentsOpenFor(null)} />
      )}

      <MobileTabBar username={myProfile?.username ?? null} />
    </div>
  );
}

function ShortItem({
  short, muted, volume, isActive, shouldMount, onVisible, signedIn, userId, registerRef, nav, liked, shareCount, onLike, onShare, onOpenComments,
}: { short: Short; muted: boolean; volume: number; isActive: boolean; shouldMount: boolean; onVisible: (id: string) => void; signedIn: boolean; userId: string | null; registerRef: (id: string, el: HTMLDivElement | null) => void; nav: ReturnType<typeof useNavigate>; liked: boolean; shareCount: number; onLike: () => void; onShare: () => void; onOpenComments: () => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const lastTapRef = useRef(0);
  const viewedRef = useRef(false);
  const externalCreator = getExternalCreator(short.tags);
  const isYouTubeVideo = !!getYouTubeVideoId(short.video_url);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    registerRef(short.id, el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) onVisible(short.id);
        }
      },
      { threshold: [0, 0.6, 1] }
    );
    io.observe(el);
    return () => { io.disconnect(); registerRef(short.id, null); };
  }, [onVisible, registerRef, short.id]);

  // Keep <video> volume in sync with global control
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = muted;
  }, [volume, muted, shouldMount]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.currentTime = 0;
      v.volume = volume;
      v.muted = muted;
      v.play().catch(() => {
        // Autoplay with audio was blocked — fall back to muted playback.
        v.muted = true;
        v.play().catch(() => {});
      });
      let timer: number | undefined;
      if (!viewedRef.current) {
        timer = window.setTimeout(() => {
          if (!videoRef.current || videoRef.current.paused || viewedRef.current) return;
          viewedRef.current = true;
          supabase.from("video_views").insert({ video_id: short.id, user_id: userId, seconds_watched: Math.round(videoRef.current.currentTime || 2), total_seconds: Math.round(videoRef.current.duration || 0) }).then(() => {});
        }, 1800);
      }
      return () => { if (timer) window.clearTimeout(timer); };
    } else {
      v.pause();
    }
  }, [isActive, shouldMount, short.id, userId]);

  const handleTap = () => {
    const v = videoRef.current;
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      onLike();
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    if (!v) return;
    v.paused ? v.play() : v.pause();
  };

  return (
    <div
      ref={wrapRef}
      className="relative w-full h-[100dvh] snap-start snap-always flex items-center justify-center bg-black md:gap-5 md:px-4"
    >
      <div className="relative h-full w-full md:w-auto md:h-[95%] md:aspect-[9/16] max-w-full bg-black overflow-hidden md:rounded-2xl md:shadow-[0_0_60px_rgba(123,47,255,0.25)] flex items-center justify-center">
        {shouldMount ? isYouTubeVideo ? (
          <YouTubeEmbed
            src={short.video_url}
            title={short.title}
            autoPlay={isActive}
            isPlaying={isActive}
            muted={muted}
            volume={volume}
            loop
            className="w-full h-full"
          />
        ) : (
          <video
            ref={videoRef}
            src={resolveVideoSrc(pickRendition(parseRenditions(short.renditions), short.video_url))}
            poster={short.thumbnail_url}
            loop
            muted={muted}
            playsInline
            preload={isActive ? "auto" : "metadata"}
            onClick={handleTap}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              const bar = progressRef.current;
              if (bar && v.duration) bar.style.width = `${(v.currentTime / v.duration) * 100}%`;
            }}
            className="w-full h-full object-contain md:max-w-full md:max-h-full md:w-auto md:h-auto"
          />
        ) : (
          <img src={short.thumbnail_url || getYouTubeThumbnail(short.video_url) || ""} alt="" className="max-w-full max-h-full w-auto h-auto object-contain opacity-70" loading="lazy" />
        )}

        {isActive && (
          <div className="absolute bottom-16 md:bottom-0 left-0 right-0 h-1 bg-white/10 z-30">
            <div ref={progressRef} className="h-full bg-brand-orange" style={{ width: "0%" }} />
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 p-4 pb-20 pr-20 md:p-5 md:pb-5 md:pr-5 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white">
          {externalCreator ? (
            <div className="flex items-center gap-2 mb-3">
              <span className="w-10 h-10 rounded-full bg-bg-surface border border-rise flex items-center justify-center font-bold">▶</span>
              <div>
                <div className="font-bold">{externalCreator}</div>
                <span className="text-xs uppercase tracking-wide text-brand-orange font-bold">Original YouTube creator</span>
              </div>
            </div>
          ) : short.profiles && (
            <Link to="/$username" params={{ username: short.profiles.username }} className="flex items-center gap-2 mb-3">
              <div className="w-10 h-10 rounded-full bg-bg-surface border-2 border-brand-purple flex items-center justify-center font-bold overflow-hidden">
                {short.profiles.avatar_url ? (
                  <img src={short.profiles.avatar_url} alt={short.profiles.username} className="w-full h-full object-cover" />
                ) : (
                  short.profiles.display_name[0]?.toUpperCase()
                )}
              </div>
              <div>
                <div className="font-bold flex items-center gap-1.5">
                  @{short.profiles.username}
                  {short.profiles.creator_tier !== "new" && <span className="text-xs text-accent-gold">●</span>}
                </div>
                <span className="text-xs uppercase tracking-wide text-brand-orange font-bold">{short.category}</span>
              </div>
            </Link>
          )}
          <h2 className="font-display font-black text-xl uppercase leading-tight">{short.title}</h2>
          {short.description && <p className="text-sm text-white/75 mt-1 line-clamp-2">{short.description}</p>}
        </div>
      </div>

      {/* Actions live OUTSIDE the video frame, YouTube-style */}
      <div className="absolute right-2 bottom-24 md:static md:self-center flex flex-col gap-4 md:gap-5 items-center text-white shrink-0 z-30">
        <ActionBtn
          icon={<Heart className={`w-6 h-6 ${liked ? "fill-brand-orange text-brand-orange" : ""}`} />}
          count={short.like_count}
          onClick={onLike}
        />
        <ActionBtn icon={<MessageCircle className="w-6 h-6" />} count={short.comment_count ?? 0} onClick={onOpenComments} />
        <ActionBtn icon={<Share2 className="w-6 h-6" />} count={shareCount} onClick={() => { onShare(); shareShort(short.title, short.id); }} />
        <ActionBtn icon={<Repeat2 className="w-6 h-6 text-brand-orange" />} count={null} onClick={() => remix(short.id, short.title, short.profiles?.username ?? null, signedIn, nav)} />
      </div>
    </div>
  );
}

function SponsoredShort({
  id, muted, volume, isActive, shouldMount, onVisible, registerRef,
}: { id: string; muted: boolean; volume: number; isActive: boolean; shouldMount: boolean; onVisible: (id: string) => void; registerRef: (id: string, el: HTMLDivElement | null) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [fallback, setFallback] = useState(false);


  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    registerRef(id, el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) onVisible(id);
        }
      },
      { threshold: [0, 0.6, 1] }
    );
    io.observe(el);
    return () => { io.disconnect(); registerRef(id, null); };
  }, [id, onVisible, registerRef]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = muted;
  }, [volume, muted, shouldMount]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.currentTime = 0;
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    } else {
      v.pause();
    }
  }, [isActive, shouldMount]);

  return (
    <div
      ref={wrapRef}
      className="relative w-full h-[100dvh] snap-start snap-always flex items-center justify-center bg-black md:gap-5 md:px-4"
    >
      <div className="relative h-full w-full md:w-auto md:h-[95%] md:aspect-[9/16] max-w-full bg-black overflow-hidden md:rounded-2xl md:shadow-[0_0_60px_rgba(123,47,255,0.25)] flex items-center justify-center">
        {shouldMount && (
          <ImaVideoAd
            isActive={isActive}
            muted={muted}
            volume={volume}
            onFallback={() => setFallback(true)}
          />
        )}
        {fallback && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black text-white/60 text-sm">
            <span>No sponsor right now</span>
            <span className="text-xs text-white/40">Swipe to keep watching</span>
          </div>
        )}

        <span className="absolute top-4 left-4 z-30 rounded-full bg-black/55 backdrop-blur px-3 py-1 text-[11px] font-stat font-semibold uppercase tracking-wider text-white/90 border border-white/10 pointer-events-none">
          Sponsored
        </span>
      </div>
    </div>
  );
}

async function like(videoId: string, signedIn: boolean) {

  if (!signedIn) return toast.error("Sign in to like");
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  const { error } = await supabase.from("video_likes").insert({ video_id: videoId, user_id: u.user.id });
  if (error && !error.message.includes("duplicate")) return toast.error(error.message);
  toast.success("Liked");
}
async function save(videoId: string, signedIn: boolean) {
  if (!signedIn) return toast.error("Sign in to save");
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  const { error } = await supabase.from("video_saves").insert({ video_id: videoId, user_id: u.user.id });
  if (error) return toast.error(error.message);
  toast.success("Saved to your playlist");
}

async function shareShort(title: string, videoId: string) {
  const url = `${window.location.origin}/watch/${videoId}`;
  if (typeof navigator !== "undefined" && (navigator as any).share) {
    try { await (navigator as any).share({ title, url }); return; } catch (_e) { /* user cancelled */ }
  }
  try { await navigator.clipboard?.writeText(url); toast.success("Link copied"); } catch (_e) { toast.error("Could not share"); }
}

function remix(videoId: string, title: string, username: string | null, signedIn: boolean, nav: ReturnType<typeof useNavigate>) {
  if (!signedIn) return toast.error("Sign in to remix");
  toast.success(username ? `Remixing @${username}` : "Remixing — upload your take");
  nav({ to: "/studio/upload", search: { remix: videoId, title, source: username ?? undefined, audio: "1" } as any });
}

function ActionBtn({ icon, count, onClick }: { icon: React.ReactNode; count: number | null; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1">
      <span className="w-12 h-12 rounded-full bg-black/50 backdrop-blur border border-white/10 flex items-center justify-center hover:bg-white/10">
        {icon}
      </span>
      {count !== null && <span className="text-xs font-stat font-semibold drop-shadow">{count}</span>}
    </button>
  );
}

function CenterMsg({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center text-center px-4">
      <div>{children}</div>
    </div>
  );
}
