import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, Bookmark, Share2, ChevronLeft, Eye, Flame, MessageCircle, Send } from "lucide-react";
import toast from "react-hot-toast";
import { AppShell } from "@/components/shell/AppShell";
import { useAuthGate } from "@/hooks/use-auth-gate";
import { UserAvatar } from "@/components/UserAvatar";
import { VideoPlayer } from "@/components/VideoPlayer";
import { ImaVideoAd } from "@/components/ImaVideoAd";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { checkInStreak } from "@/lib/streak.functions";
import { resolveVideoSrc } from "@/lib/video-url";
import { parseRenditions, pickRendition, type Rendition } from "@/lib/transcode";
import { useMyProfile } from "@/hooks/use-profile";
import { ogImageUrl } from "@/lib/site";
import { getExternalCreator } from "@/lib/youtube";

export const Route = createFileRoute("/watch/$id")({
  head: ({ params }) => ({
    meta: [
      { title: "Watch on RiseUp" },
      { name: "description", content: "Watch this RiseUp video — discipline, fitness, study, mindset and entrepreneurship, without the noise." },
      { property: "og:title", content: "Watch on RiseUp" },
      { property: "og:description", content: "Self-improvement first. No infinite scroll. No noise." },
      { property: "og:type", content: "video.other" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: ogImageUrl({ type: "video", id: params.id }) },
      { name: "twitter:image", content: ogImageUrl({ type: "video", id: params.id }) },
    ],
  }),
  component: WatchPage,
});

function WatchPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [quality, setQuality] = useState<string>("auto");
  const [adDone, setAdDone] = useState(false);
  const [adMuted, setAdMuted] = useState(true);
  const { requireAuth } = useAuthGate();
  useEffect(() => { setAdDone(false); }, [id]);


  const { data: video, isLoading } = useQuery({
    queryKey: ["watch", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("*, profiles(username, display_name, avatar_url, creator_tier, follower_count)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Quality ladder produced by the in-browser encoder at upload time.
  const renditions = useMemo(() => parseRenditions((video as any)?.renditions), [video]);
  const activeSrc = useMemo(() => {
    const fallback = (video as any)?.video_url ?? "";
    if (!renditions.length) return fallback;
    if (quality === "auto") return pickRendition(renditions, fallback);
    return renditions.find((r: Rendition) => String(r.height) === quality)?.url ?? fallback;
  }, [renditions, quality, video]);

  // if the video is a short, send the user to the shorts feed instead
  useEffect(() => {
    if (video?.is_short) {
      try { sessionStorage.setItem("riseup:shorts:active", video.id); } catch {}
      nav({ to: "/shorts" });
    }
  }, [video, nav]);

  useEffect(() => {
    const ch = supabase
      .channel(`watch-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "videos", filter: `id=eq.${id}` }, () => qc.invalidateQueries({ queryKey: ["watch", id] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "video_comments", filter: `video_id=eq.${id}` }, () => qc.invalidateQueries({ queryKey: ["comments", id] }))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles" }, (payload) => {
        const row: any = payload.new;
        qc.setQueryData(["watch", id], (old: any) => old?.user_id === row.id ? { ...old, profiles: { username: row.username, display_name: row.display_name, avatar_url: row.avatar_url, creator_tier: row.creator_tier, follower_count: row.follower_count } } : old);
        qc.setQueryData(["comments", id], (old: any) => Array.isArray(old) ? old.map((c: any) => c.user_id === row.id ? { ...c, profiles: { username: row.username, display_name: row.display_name, avatar_url: row.avatar_url } } : c) : old);
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, qc]);

  const { data: comments = [] } = useQuery({
    queryKey: ["comments", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("video_comments").select("*, profiles(username, display_name, avatar_url)").eq("video_id", id).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const streakFiredRef = useRef(false);
  const viewFiredRef = useRef(false);
  const [completion, setCompletion] = useState(0);

  if (isLoading) return <Center>Loading…</Center>;
  if (!video) return <Center>Video not found</Center>;

  const profile: any = Array.isArray(video.profiles) ? video.profiles[0] : video.profiles;
  const externalCreator = getExternalCreator(video.tags);

  const onTimeUpdate = async (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    if (!v.duration) return;
    const pct = v.currentTime / v.duration;
    setCompletion(pct);
    if (pct >= 0.25 && !viewFiredRef.current) {
      viewFiredRef.current = true;
      supabase.from("video_views").insert({ video_id: video.id, user_id: user?.id ?? null, seconds_watched: Math.round(v.currentTime), total_seconds: Math.round(v.duration), completion_rate: pct }).then(() => {});
    }
    if (pct >= 0.8 && !streakFiredRef.current && user) {
      streakFiredRef.current = true;
      try {
        const res = await checkInStreak();
        if (res?.current_streak) toast.success(`🔥 ${res.current_streak}-day streak`, { duration: 2500 });
      } catch (err: any) { console.warn("streak check-in failed:", err?.message); }
    }
  };

  const like = async () => {
    if (!requireAuth(undefined, "Sign in to like videos and support creators.") || !user) return;
    const { error } = await supabase.from("video_likes").insert({ video_id: video.id, user_id: user.id });
    if (error && !error.message.includes("duplicate")) return toast.error(error.message);
    toast.success("Liked");
  };
  const save = async () => {
    if (!requireAuth(undefined, "Sign in to save videos to your library.") || !user) return;
    const { error } = await supabase.from("video_saves").insert({ video_id: video.id, user_id: user.id });
    if (error && !error.message.includes("duplicate")) return toast.error(error.message);
    toast.success("Saved");
  };
  const postComment = async () => {
    if (!requireAuth(undefined, "Sign in to join the conversation.") || !user) return;
    const body = comment.trim();
    if (!body) return;
    // Optimistic prepend
    const tempId = `tmp-${Date.now()}`;
    const { data: me } = await supabase.from("profiles").select("username, display_name, avatar_url").eq("id", user.id).maybeSingle();
    qc.setQueryData(["comments", id], (prev: any[] = []) => [
      { id: tempId, video_id: video.id, user_id: user.id, body, created_at: new Date().toISOString(), profiles: me },
      ...prev,
    ]);
    setComment("");
    const { data: inserted, error } = await supabase.from("video_comments").insert({ video_id: video.id, user_id: user.id, body }).select("*, profiles(username, display_name, avatar_url)").maybeSingle();
    if (error) {
      qc.setQueryData(["comments", id], (prev: any[] = []) => prev.filter(c => c.id !== tempId));
      return toast.error(error.message);
    }
    // Replace temp with real row
    qc.setQueryData(["comments", id], (prev: any[] = []) => {
      const withoutTemp = prev.filter(c => c.id !== tempId && c.id !== inserted?.id);
      return inserted ? [inserted, ...withoutTemp] : withoutTemp;
    });
  };
  const share = async () => {
    const url = window.location.href;
    if ((navigator as any).share) { try { await (navigator as any).share({ title: video.title, url }); return; } catch {} }
    try { await navigator.clipboard.writeText(url); toast.success("Link copied"); } catch { toast.error("Could not copy"); }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-safe-nav lg:pb-6">
        <button onClick={() => nav({ to: "/feed" })} className="text-sm text-text-secondary hover:text-text-primary inline-flex items-center gap-1 mb-3">
          <ChevronLeft className="w-4 h-4" /> Back to feed
        </button>
        {!adDone ? (
          <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden">
            <ImaVideoAd
              key={`preroll-${id}`}
              isActive
              muted={adMuted}
              volume={1}
              objectFit="contain"
              onComplete={() => setAdDone(true)}
              onFallback={() => setAdDone(true)}
            />
            <span className="absolute top-3 left-3 z-30 rounded-full bg-black/60 px-3 py-1 text-[11px] font-stat font-semibold uppercase tracking-wider text-white/90 pointer-events-none">
              Ad · your video starts after this
            </span>
            {adMuted && (
              <button onClick={() => setAdMuted(false)} className="absolute bottom-3 left-3 z-30 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white">
                Tap for sound
              </button>
            )}
          </div>
        ) : (
          <VideoPlayer
            src={resolveVideoSrc(activeSrc)}
            title={video.title}
            poster={video.thumbnail_url}
            renditions={renditions}
            quality={quality}
            onQualityChange={setQuality}
            onTimeUpdate={onTimeUpdate}
            autoPlay
          />
        )}


        <div className="mt-4 flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0 flex-1">
            <span className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-brand-purple uppercase font-bold tracking-wide mb-2">{video.category}</span>
            <h1 className="font-display font-black text-2xl uppercase leading-tight">{video.title}</h1>
            {externalCreator ? (
              <div className="mt-2 inline-flex items-center gap-2">
                <span className="w-10 h-10 rounded-full bg-bg-surface border border-rise flex items-center justify-center font-bold">▶</span>
                <div>
                  <div className="font-semibold">{externalCreator}</div>
                  <div className="text-xs text-text-tertiary">Original YouTube creator</div>
                </div>
              </div>
            ) : profile && (
              <Link to="/$username" params={{ username: profile.username }} className="mt-2 inline-flex items-center gap-2 group">
                <UserAvatar src={profile.avatar_url} name={profile.display_name ?? profile.username} />
                <div>
                  <div className="font-semibold group-hover:text-brand-purple">@{profile.username}</div>
                  <div className="text-xs text-text-tertiary font-stat">{profile.follower_count ?? 0} followers</div>
                </div>
              </Link>
            )}
            <div className="flex gap-4 mt-3 text-sm text-text-tertiary font-stat">
              <span className="inline-flex items-center gap-1"><Eye className="w-4 h-4" /> {video.view_count}</span>
              <span className="inline-flex items-center gap-1"><Heart className="w-4 h-4" /> {video.like_count}</span>
              <span className="inline-flex items-center gap-1"><Bookmark className="w-4 h-4" /> {video.save_count}</span>
              <span className="inline-flex items-center gap-1"><MessageCircle className="w-4 h-4" /> {video.comment_count ?? comments.length}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={like} className="btn-ghost py-2 px-3 text-sm inline-flex items-center gap-1"><Heart className="w-4 h-4" /> Like</button>
            <button onClick={save} className="btn-ghost py-2 px-3 text-sm inline-flex items-center gap-1"><Bookmark className="w-4 h-4" /> Save</button>
            <button onClick={share} className="btn-ghost py-2 px-3 text-sm inline-flex items-center gap-1"><Share2 className="w-4 h-4" /> Share</button>
            <button onClick={() => toast.success("Streak +1 today")} className="btn-primary py-2 px-3 text-sm inline-flex items-center gap-1"><Flame className="w-4 h-4" /> Streak</button>
          </div>
        </div>
        {video.description && (
          <div className="card-rise p-5 mt-5 whitespace-pre-wrap text-text-secondary">{video.description}</div>
        )}
        <section className="card-rise p-5 mt-5">
          <h2 className="font-display font-black uppercase mb-4">Comments</h2>
          <div className="flex gap-2 mb-5">
            <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment" className="flex-1 px-3 py-2.5" />
            <button onClick={postComment} className="btn-primary py-2 px-4 inline-flex items-center gap-2"><Send className="w-4 h-4" /> Post</button>
          </div>
          <div className="space-y-3">
            {comments.map((c: any) => (
              <div key={c.id} className="border-t border-rise pt-3 flex gap-2">
                <UserAvatar src={c.profiles?.avatar_url} name={c.profiles?.display_name ?? c.profiles?.username} className="w-8 h-8" />
                <div className="min-w-0">
                  <p className="text-sm font-bold">@{c.profiles?.username ?? "user"}</p>
                  <p className="text-sm text-text-secondary whitespace-pre-wrap break-words">{c.body}</p>
                </div>
              </div>
            ))}
            {comments.length === 0 && <p className="text-sm text-text-tertiary">No comments yet.</p>}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <AppShell><div className="mx-auto max-w-5xl px-6 py-20 text-center text-text-secondary">{children}</div></AppShell>
  );
}
