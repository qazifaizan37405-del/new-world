"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/lib/types";
import VideoCard from "@/components/VideoCard";

export default function HomePage() {
  const [q, setQ] = useState("");
  const [videos, setVideos] = useState<Video[]>([]);
  const [shorts, setShorts] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQ((params.get("q") ?? "").toLowerCase());

    let active = true;

    async function loadVideos() {
      const [regularResult, shortsResult] = await Promise.all([
        supabase
          .from("videos")
          .select("*, profiles!videos_user_id_fkey(display_name, avatar_url)")
          .eq("is_short", false)
          .order("created_at", { ascending: false }),
        supabase
          .from("videos")
          .select("*, profiles!videos_user_id_fkey(display_name, avatar_url)")
          .eq("is_short", true)
          .order("created_at", { ascending: false })
          .limit(3),
      ]);

      if (!active) return;

      if (regularResult.error) {
        setError(regularResult.error.message);
      } else {
        setVideos((regularResult.data as Video[]) ?? []);
      }

      if (!shortsResult.error) {
        setShorts((shortsResult.data as Video[]) ?? []);
      }

      setLoading(false);
    }

    void loadVideos();

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      videos.filter((v) =>
        `${v.title} ${v.description ?? ""} ${v.profiles?.display_name ?? ""}`
          .toLowerCase()
          .includes(q)
      ),
    [videos, q]
  );

  const recommended = filtered.slice(0, 2);
  const trending = filtered.slice(2);

  return (
    <main className="page home-page">
      <video
        className="home-video"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      >
        <source src="/profile.mp4" type="video/mp4" />
      </video>

      <div className="home-layout">
        <div className="home-main-column">
          <section className="hero">
            <div className="eyebrow">WATCH • CREATE • SHARE</div>
            <h1>A New World of Entertainment is Here!</h1>
            <p>
              Discover creators, share your stories, and explore videos from around
              the world.
            </p>
            <a className="upload-link" href="/upload">
              ＋ Upload a video
            </a>
          </section>

          <div className="section-head">
            <h2>{q ? `Search results for “${q}”` : "Trending videos"}</h2>
            <span className="muted">{filtered.length} videos</span>
          </div>

          {loading ? (
            <div className="empty">Loading videos…</div>
          ) : error ? (
            <div className="empty">
              Could not load videos: {error}. Check your Supabase connection.
            </div>
          ) : trending.length ? (
            <div className="video-grid">
              {trending.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          ) : (
            <div className="empty">
              {filtered.length
                ? "More videos will appear here as creators upload."
                : "No videos found. Be the first to upload!"}
            </div>
          )}
        </div>

        <aside className="home-right-column">
          <section className="home-side-panel">
            <div className="home-panel-heading">
              <h2>⚡ Shorts</h2>
              <Link href="/shorts">View all</Link>
            </div>

            {shorts.length ? (
              <div className="home-shorts-list">
                {shorts.map((video) => (
                  <Link
                    href="/shorts"
                    className="home-short-item"
                    key={video.id}
                  >
                    {video.thumbnail_url ? (
                      <img src={video.thumbnail_url} alt={video.title} />
                    ) : (
                      <div className="home-side-placeholder">▶</div>
                    )}
                    <span>{video.title}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="home-panel-empty">No Shorts uploaded yet.</p>
            )}
          </section>

          <section className="home-side-panel">
            <div className="home-panel-heading">
              <h2>✦ Recommended</h2>
            </div>

            {recommended.length ? (
              <div className="home-recommended-list">
                {recommended.map((video) => (
                  <Link
                    href={`/watch/${video.id}`}
                    className="home-recommended-item"
                    key={video.id}
                  >
                    {video.thumbnail_url ? (
                      <img src={video.thumbnail_url} alt={video.title} />
                    ) : (
                      <div className="home-side-placeholder">▶</div>
                    )}
                    <span>
                      <strong>{video.title}</strong>
                      <small>
                        {video.profiles?.display_name || "NEW WORLD creator"}
                      </small>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="home-panel-empty">Recommended videos will appear here.</p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
