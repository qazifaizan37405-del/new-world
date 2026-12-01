"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import type { Video } from "@/lib/types";

type CommentRow = { id: string; content: string; created_at: string; user_id: string; profiles?: { display_name: string | null } | null };

export default function WatchPage() {
  const { id } = useParams<{id: string}>();
  const { user } = useAuth();
  const [video, setVideo] = useState<Video | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [commentLikeCounts, setCommentLikeCounts] = useState<Record<string, number>>({});
  const [likedComments, setLikedComments] = useState<string[]>([]);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const viewRecorded = useRef(false);

  async function load() {
    const { data } = await supabase.from("videos").select("*, profiles!videos_user_id_fkey(display_name, avatar_url)").eq("id", id).maybeSingle();
    setVideo(data as Video | null);
    const { count } = await supabase.from("likes").select("*", { count: "exact", head: true }).eq("video_id", id);
    setLikeCount(count ?? 0);
    const { data: rows } = await supabase.from("comments").select("*, profiles!comments_user_id_fkey(display_name)").eq("video_id", id).order("created_at", {ascending:false});
    setComments((rows as CommentRow[]) ?? []);
    if (rows?.length) {
      const { data: commentLikes } = await supabase.from("comment_likes").select("comment_id,user_id").in("comment_id", rows.map((c: CommentRow) => c.id));
      const counts: Record<string, number> = {};
      (commentLikes ?? []).forEach((like) => { counts[like.comment_id] = (counts[like.comment_id] ?? 0) + 1; });
      setCommentLikeCounts(counts);
      setLikedComments((commentLikes ?? []).filter((like) => like.user_id === user?.id).map((like) => like.comment_id));
    } else {
      setCommentLikeCounts({});
      setLikedComments([]);
    }
    if (user && data) {
      const { error: historyError } = await supabase.from("watch_history").upsert(
        { user_id: user.id, video_id: id, watched_at: new Date().toISOString() },
        { onConflict: "user_id,video_id" }
      );
      if (historyError) {
        console.error("Watch history save failed:", historyError);
        setMessage("History save error: " + historyError.message);
      }
      const [{ data: like }, { data: sub }] = await Promise.all([
        supabase.from("likes").select("video_id").eq("video_id", id).eq("user_id", user.id).maybeSingle(),
        supabase.from("subscriptions").select("channel_id").eq("subscriber_id", user.id).eq("channel_id", data.user_id).maybeSingle(),
      ]);
      setLiked(!!like); setSubscribed(!!sub);
    }
  }
  useEffect(() => {
    viewRecorded.current = false;
    void load();
  }, [id, user?.id]);

  async function recordView() {
    if (!user || viewRecorded.current) return;
    viewRecorded.current = true;
    const { error } = await supabase.rpc("record_video_view", {
      p_video_id: id,
    });
    if (error) {
      viewRecorded.current = false;
      console.error("Could not record video view:", error.message);
    }
  }

  async function toggleLike() {
    if (!user) { setMessage("Log in to like videos."); return; }
    if (liked) await supabase.from("likes").delete().eq("video_id", id).eq("user_id", user.id);
    else await supabase.from("likes").insert({video_id:id,user_id:user.id});
    setLiked(!liked);
    setLikeCount(Math.max(0, likeCount + (liked ? -1 : 1)));
  }
  async function toggleSubscribe() {
    if (!user || !video) { setMessage("Log in to subscribe."); return; }
    if (user.id === video.user_id) return;
    if (subscribed) await supabase.from("subscriptions").delete().eq("subscriber_id",user.id).eq("channel_id",video.user_id);
    else await supabase.from("subscriptions").insert({subscriber_id:user.id,channel_id:video.user_id});
    setSubscribed(!subscribed);
  }
  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { setMessage("Log in to comment."); return; }
    const { error } = await supabase.from("comments").insert({video_id:id,user_id:user.id,content:text.trim()});
    if (error) setMessage(error.message); else { setText(""); await load(); }
  }

  if (!video) return <main className="page"><div className="empty">Loading video or video not found…</div></main>;
  return <main className="page watch-page"><div className="watch-layout"><section>
    <video
      className="player"
      controls
      autoPlay
      playsInline
      muted
      poster={video.thumbnail_url ?? undefined}
      src={video.video_url}
      onTimeUpdate={(e) => {
        if (e.currentTarget.currentTime >= 10) void recordView();
      }}
    />
    <h1 className="watch-title">{video.title}</h1>
    <p className="muted">{video.views} views · {new Date(video.created_at).toLocaleString()}</p>
    <div className="actions">
      <button className="secondary eye-button" onClick={toggleLike}>
        <video className="button-eye-video" autoPlay muted loop playsInline aria-hidden="true"><source src="/eyes/red-eye.mp4" type="video/mp4" /></video>
        <span>{liked ? "♥ Liked" : "♡ Like"} ({likeCount})</span>
      </button>
      <button className="secondary eye-button" onClick={() => {
        if (navigator.share) {
          navigator.share({ title: video.title, url: window.location.href }).catch(() => {});
        } else {
          navigator.clipboard.writeText(window.location.href);
          setMessage("Link copied!");
        }
      }}>
        <video className="button-eye-video" autoPlay muted loop playsInline aria-hidden="true"><source src="/eyes/share-animation.mp4" type="video/mp4" /></video>
        <span>↗ Share</span>
      </button>
      <button className="secondary eye-button" onClick={() => document.getElementById("comments-section")?.scrollIntoView({ behavior: "smooth" })}>
        <video className="button-eye-video" autoPlay muted loop playsInline aria-hidden="true"><source src="/eyes/comments-animation.mp4" type="video/mp4" /></video>
        <span>💬 Comments</span>
      </button>
      <button className="secondary eye-button" onClick={toggleSubscribe}>
        <video className="button-eye-video" autoPlay muted loop playsInline aria-hidden="true"><source src="/eyes/blue-eye.mp4" type="video/mp4" /></video>
        <span>{subscribed ? "Subscribed" : "＋ Subscribe"}</span>
      </button>
    </div>
    {message && <p className="notice">{message}</p>}
    <p>{video.description}</p>
    <h2 id="comments-section">Comments ({comments.length})</h2>
    <form onSubmit={addComment}><textarea className="field" rows={3} value={text} onChange={e=>setText(e.target.value)} placeholder="Add a comment…" required /><button className="primary">Comment</button></form>
    {comments.map(c=><div className="comment" key={c.id}><strong>{c.profiles?.display_name || "NEW WORLD user"}</strong><p>{c.content}</p></div>)}
  </section><aside className="panel"><h3>About this video</h3><p className="muted">Creator</p><a href={`/channel/${video.user_id}`}>{video.profiles?.display_name || "View channel"}</a></aside></div></main>;
}
