"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/lib/types";
import VideoCard from "@/components/VideoCard";

export default function HomePage() {
  const [q, setQ] = useState("");
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQ((params.get("q") ?? "").toLowerCase());
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("*, profiles!videos_user_id_fkey(display_name, avatar_url)")
        .eq("is_short", false)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) setError(error.message);
      setVideos((data as Video[]) ?? []);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => videos.filter(v =>
    `${v.title} ${v.description ?? ""} ${v.profiles?.display_name ?? ""}`.toLowerCase().includes(q)
  ), [videos, q]);

  return <main className="page home-page">
    <section className="hero">
      <div className="eyebrow">WATCH • CREATE • SHARE</div>
      <h1>A New World of Entertainment is Here!</h1>
      <p>Discover creators, share your stories, and explore videos from around the world.</p>
      <a className="upload-link" href="/upload">＋ Upload a video</a>
    </section>
    <div className="section-head"><h2>{q ? `Search results for “${q}”` : "Trending videos"}</h2><span className="muted">{filtered.length} videos</span></div>
    {loading ? <div className="empty">Loading videos…</div> :
      error ? <div className="empty">Could not load videos: {error}. Apply the SQL migration and check your Supabase URL/key.</div> :
      filtered.length ? <div className="video-grid">{filtered.map(video => <VideoCard key={video.id} video={video} />)}</div> :
      <div className="empty">No videos yet. Be the first to upload!</div>}
  </main>;
}
