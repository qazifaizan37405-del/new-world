"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import type { Video } from "@/lib/types";

type CommentRow = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles?: { display_name: string | null } | null;
};

export default function ShortsPage() {
  const { user } = useAuth();
  const [videos, setVideos] = useState<Video[]>([]);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [subscribedIds, setSubscribedIds] = useState<string[]>([]);
  const [activeCommentsVideoId, setActiveCommentsVideoId] = useState<string | null>(null);
  const [shortComments, setShortComments] = useState<CommentRow[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);
  const activeVideoRef = useRef<HTMLVideoElement | null>(null);
  const soundEnabledRef = useRef(false);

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
        setLikedIds(
          (likes ?? [])
            .filter(like => like.user_id === user?.id)
            .map(like => like.video_id)
        );
      }

      setLoading(false);
    }

    void loadShorts();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    let active = true;

    async function loadSubscriptions() {
      if (!user || videos.length === 0) {
        setSubscribedIds([]);
        return;
      }

      const creatorIds = [...new Set(
        videos.map(video => video.user_id).filter(id => id !== user.id)
      )];

      if (creatorIds.length === 0) {
        setSubscribedIds([]);
        return;
      }

      const { data, error } = await supabase
        .from("subscriptions")
        .select("channel_id")
        .eq("subscriber_id", user.id)
        .in("channel_id", creatorIds);

      if (!active) return;

      if (error) {
        setMessage(error.message);
        return;
      }

      setSubscribedIds((data ?? []).map(row => row.channel_id));
    }

    void loadSubscriptions();

    return () => {
      active = false;
    };
  }, [videos, user?.id]);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || videos.length === 0) return;

    const videoElements = Array.from(
      feed.querySelectorAll<HTMLVideoElement>("[data-short-video]")
    );

    let frame = 0;
    let playVersion = 0;

    function stopOtherVideos(active: HTMLVideoElement | null) {
      videoElements.forEach(video => {
        if (video !== active) {
          video.muted = true;
          video.pause();
        }
      });
    }

    function activateVideo(video: HTMLVideoElement) {
      if (activeVideoRef.current !== video) {
        playVersion++;
        activeVideoRef.current = video;
      }

      stopOtherVideos(video);

      if (video.paused) {
        const version = playVersion;
        video.muted = true;

        void video.play().then(() => {
          if (version === playVersion && activeVideoRef.current === video) {
            video.muted = !soundEnabledRef.current;
          } else {
            video.muted = true;
            video.pause();
          }
        }).catch((error: unknown) => {
          if (version === playVersion && activeVideoRef.current === video) {
            const detail = error instanceof Error
              ? `${error.name}: ${error.message}`
              : String(error);
            setMessage(`Autoplay error: ${detail}`);
          }
        });
      } else {
        video.muted = !soundEnabledRef.current;
      }
    }

    function syncActiveVideo() {
      const feedRect = feed!.getBoundingClientRect();
      const feedCenter = feedRect.top + feedRect.height / 2;

      let nearest: HTMLVideoElement | null = null;
      let nearestDistance = Infinity;

      videoElements.forEach(video => {
        const rect = video.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const distance = Math.abs(center - feedCenter);

        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = video;
        }
      });

      if (nearest && nearestDistance < feedRect.height * 0.6) {
        activateVideo(nearest);
      } else {
        playVersion++;
        activeVideoRef.current = null;
        stopOtherVideos(null);
      }
    }

    function scheduleSync() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncActiveVideo);
    }

    function enforceSingleVideo(event: Event) {
      const playingVideo = event.currentTarget as HTMLVideoElement;
      if (playingVideo !== activeVideoRef.current) {
        playingVideo.muted = true;
        playingVideo.pause();
      }
    }

    videoElements.forEach(video => {
      video.pause();
      video.muted = true;
      video.addEventListener("play", enforceSingleVideo);
    });

    feed.addEventListener("scroll", scheduleSync, { passive: true });
    feed.addEventListener("scrollend", scheduleSync);
    feed.addEventListener("touchend", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync);
    scheduleSync();

    return () => {
      playVersion++;
      cancelAnimationFrame(frame);
      activeVideoRef.current = null;
      feed.removeEventListener("scroll", scheduleSync);
      feed.removeEventListener("scrollend", scheduleSync);
      feed.removeEventListener("touchend", scheduleSync);
      window.removeEventListener("resize", scheduleSync);

      videoElements.forEach(video => {
        video.removeEventListener("play", enforceSingleVideo);
        video.muted = true;
        video.pause();
      });
    };
  }, [videos]);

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

  async function toggleSubscription(channelId: string) {
    if (!user) {
      setMessage("Please log in to follow creators.");
      return;
    }

    if (user.id === channelId) return;

    const alreadySubscribed = subscribedIds.includes(channelId);

    if (alreadySubscribed) {
      const { error } = await supabase
        .from("subscriptions")
        .delete()
        .eq("subscriber_id", user.id)
        .eq("channel_id", channelId);

      if (error) {
        setMessage(error.message);
        return;
      }

      setSubscribedIds(ids => ids.filter(id => id !== channelId));
    } else {
      const { error } = await supabase
        .from("subscriptions")
        .insert({ subscriber_id: user.id, channel_id: channelId });

      if (error) {
        setMessage(error.message);
        return;
      }

      setSubscribedIds(ids => [...ids, channelId]);
    }
  }

  async function openComments(videoId: string) {
    setActiveCommentsVideoId(videoId);
    setShortComments([]);
    setCommentsLoading(true);

    const { data, error } = await supabase
      .from("comments")
      .select("*, profiles!comments_user_id_fkey(display_name)")
      .eq("video_id", videoId)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setShortComments((data as CommentRow[]) ?? []);
    }

    setCommentsLoading(false);
  }

  async function addShortComment(event: React.FormEvent) {
    event.preventDefault();

    if (!user) {
      setMessage("Please log in to comment.");
      return;
    }

    if (!activeCommentsVideoId || !commentText.trim()) return;

    const { error } = await supabase.from("comments").insert({
      video_id: activeCommentsVideoId,
      user_id: user.id,
      content: commentText.trim()
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setCommentText("");
    await openComments(activeCommentsVideoId);
  }

  return (
    <main style={{ position: "fixed", inset: 0, width: "100%", height: "100dvh", background: "#000", color: "white", zIndex: 100, overflow: "hidden" }}>


      {message && <p className="notice">{message}</p>}

      {loading ? (
        <div className="empty">Loading Shorts...</div>
      ) : error ? (
        <div className="empty">Could not load Shorts: {error}</div>
      ) : videos.length === 0 ? (
        <div className="empty">No Shorts yet. Upload your first Short!</div>
      ) : (
        <div
          ref={feedRef}
          style={{
            height: "100dvh",
            minHeight: "100dvh",
            maxHeight: "none",
            overflowY: "auto",
            scrollSnapType: "y mandatory",
            overscrollBehaviorY: "contain",
            borderRadius: 0,
            background: "#080808"
          }}
        >
          {videos.map(video => {
            const liked = likedIds.includes(video.id);
            const subscribed = subscribedIds.includes(video.user_id);

            return (
              <article
                key={video.id}
                style={{
                  height: "100%",
                  minHeight: "100%",
                  width: "100%",
                  position: "relative",
                  scrollSnapAlign: "start",
                  scrollSnapStop: "always",
                  overflow: "hidden",
                  background: "#080808"
                }}
              >
                <video
                  data-short-video
                  src={video.video_url}
                  playsInline
                  loop
                  onClick={(event) => {
                    const video = event.currentTarget;
                    soundEnabledRef.current = true;

                    feedRef.current?.querySelectorAll<HTMLVideoElement>("[data-short-video]").forEach(other => {
                      if (other !== video) {
                        other.muted = true;
                        other.pause();
                      }
                    });

                    activeVideoRef.current = video;

                    if (video.paused) {
                      video.muted = false;
                      void video.play().catch(() => {
                        video.muted = true;
                        void video.play().catch(() => {});
                      });
                    } else if (video.muted) {
                      video.muted = false;
                    } else {
                      video.pause();
                    }
                  }}
                  preload="metadata"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    background: "#080808"
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    left: 16,
                    right: 85,
                    bottom: 22,
                    color: "white",
                    textShadow: "0 1px 5px #000",
                    pointerEvents: "none"
                  }}
                >
                  <p style={{ fontWeight: 700, marginBottom: 8 }}>
                    {video.profiles?.display_name || "NEW WORLD Creator"}
                  </p>
                  {user && user.id !== video.user_id && (
                    <button
                      onClick={() => void toggleSubscription(video.user_id)}
                      style={{
                        pointerEvents: "auto",
                        background: subscribed ? "#333" : "#fff",
                        color: subscribed ? "#fff" : "#111",
                        border: "none",
                        borderRadius: 20,
                        padding: "7px 16px",
                        fontWeight: 700,
                        cursor: "pointer",
                        marginBottom: 10
                      }}
                    >
                      {subscribed ? "Following" : "Follow"}
                    </button>
                  )}
                  <h3 style={{ margin: 0 }}>{video.title}</h3>
                </div>

                <div
                  style={{
                    position: "absolute",
                    right: 12,
                    bottom: 20,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12
                  }}
                >
                  <button
                    className="secondary"
                    onClick={() => void toggleLike(video.id)}
                    style={{ background: "#222", color: "white" }}
                  >
                    {liked ? "♥" : "♡"} {likeCounts[video.id] ?? 0}
                  </button>

                  <button
                    className="secondary"
                    onClick={() => void openComments(video.id)}
                    style={{ background: "#222", color: "white" }}
                  >
                    💬 Comments
                  </button>

                  <button
                    className="secondary"
                    onClick={() => void shareVideo(video)}
                    style={{ background: "#222", color: "white" }}
                  >
                    ↗ Share
                  </button>

                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeCommentsVideoId && (
        <div style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "65dvh",
          background: "#fff",
          color: "#111",
          zIndex: 200,
          borderRadius: "20px 20px 0 0",
          display: "flex",
          flexDirection: "column",
          padding: 18,
          boxSizing: "border-box"
        }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid #ddd",
            paddingBottom: 12
          }}>
            <h3 style={{ margin: 0 }}>Comments ({shortComments.length})</h3>
            <button
              onClick={() => setActiveCommentsVideoId(null)}
              style={{ border: "none", background: "transparent", color: "#111", fontSize: 26 }}
            >
              ×
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
            {commentsLoading ? (
              <p>Loading comments...</p>
            ) : shortComments.length === 0 ? (
              <p>No comments yet. Be the first to comment!</p>
            ) : (
              shortComments.map(comment => (
                <div key={comment.id} style={{ padding: "10px 0", borderBottom: "1px solid #eee" }}>
                  <strong>{comment.profiles?.display_name || "NEW WORLD user"}</strong>
                  <p style={{ margin: "5px 0" }}>{comment.content}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addShortComment} style={{ display: "flex", gap: 8, borderTop: "1px solid #ddd", paddingTop: 12 }}>
            <input
              value={commentText}
              onChange={event => setCommentText(event.target.value)}
              placeholder={user ? "Add a comment..." : "Log in to comment"}
              disabled={!user}
              required
              style={{ flex: 1, minWidth: 0, padding: 12, border: "1px solid #ccc", borderRadius: 22, color: "#111" }}
            />
            <button
              type="submit"
              disabled={!user || !commentText.trim()}
              style={{ background: "#111", color: "#fff", border: "none", borderRadius: 22, padding: "0 16px" }}
            >
              Post
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
