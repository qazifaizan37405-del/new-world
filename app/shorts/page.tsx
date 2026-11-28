"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import type { Video } from "@/lib/types";

export default function ShortsPage() {
  const { user } = useAuth();
  const [videos, setVideos] = useState<Video[]>([]);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadShorts() {
      const { data, error } = await supabase
        .from("videos")
        .select("*, profiles!videos_user_id_fkey(display_name, avatar_url)")
        .eq("is_short", true)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      const rows = (data as Video[]) ?? [];
      setVideos(rows);

      if (rows.length > 0) {
        const { data: likes } = await supabase
          .from("likes")
          .select("video_id,user_id")
          .in("video_id", rows.map(video => video.id));

        if (!active) return;

        const counts: Record<string, number> = {};
        (likes ?? []).forEach(like => {
          counts[like.video_id] = (counts[like.video_id] ?? 0) + 1;
        });

        setLikeCounts(counts);
        setLikedIds((likes ?? [])
          .filter(like => like.user_id === user?.id)
          .map(like => like.video_id));
      }

      setLoading(false);
    }

    void loadShorts();
    return () => { active = false; };
  }, [user?.id]);

  async function toggleLike(videoId: string) {
    if (!user) {
      setMessage("Please log in to like Shorts.");
      return;
    }

    const alreadyLiked = likedIds.includes(videoId);

    if (alreadyLiked) {
      const { error } = await supabase.from("likes")
        .delete()
        .eq("video_id", videoId)
        .eq("user_id", user.id);

      if (error) {
        setMessage(error.message);
        return;
      }

      setLikedIds(ids => ids.filter(id => id !== videoId));
      setLikeCounts(counts => ({
        ...counts,
        [videoId]: Math.max(0, (counts[videoId] ?? 0) - 1)
      }));
    } else {
      const { error } = await supabase.from("likes")
        .insert({ video_id: videoId, user_id: user.id });

      if (error) {
        setMessage(error.message);
        return;
      }

      setLikedIds(ids => [...ids, videoId]);
      setLikeCounts(counts => ({
        ...counts,
        [videoId]: (counts[videoId] ?? 0) + 1
      }));
    }
  }

  async function shareVideo(video: Video) {
    const url = `${window.location.origin}/watch/${video.id}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: video.title, url });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(url);
        setMessage("Short link copied!");
      } catch {
        setMessage("Could not copy link.");
      }
    }
  }

  return (
    <main className="page">
      <h1>NEW WORLD Shorts</h1>
      <p className="muted">Watch short videos from creators.</p>

      {message && <p className="notice">{message}</p>}

      {loading ? (
        <div className="empty">Loading Shorts...</div>
      ) : error ? (
        <div className="empty">Could not load Shorts: {error}</div>
      ) : videos.length === 0 ? (
        <div className="empty">No Shorts yet. Upload your first Short!</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 20 }}>
          {videos.map(video => {
            const liked = likedIds.includes(video.id);

            return (
              <article key={video.id} style={{ maxWidth: 360, width: "100%", margin: "0 auto" }}>
                <video
                  src={video.video_url}
                  controls
                  playsInline
                  preload="metadata"
                  style={{ width: "100%", aspectRatio: "9 / 16", objectFit: "contain", background: "#111", borderRadius: 16 }}
                />

                <h3>{video.title}</h3>
                <p className="muted">{video.profiles?.display_name || "NEW WORLD Creator"}</p>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "12px 0" }}>
                  <button className="secondary" onClick={() => void toggleLike(video.id)}>
                    {liked ? "♥ Liked" : "♡ Like"} ({likeCounts[video.id] ?? 0})
                  </button>

                  <Link className="secondary" href={`/watch/${video.id}#comments-section`}>
                    💬 Comments
                  </Link>

                  <button className="secondary" onClick={() => void shareVideo(video)}>
                    ↗ Share
                  </button>
                </div>

                <Link href={`/watch/${video.id}`}>Open video</Link>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
