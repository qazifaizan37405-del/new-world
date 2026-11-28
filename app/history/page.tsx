"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

type HistoryRow = {
  video_id: string;
  watched_at: string;
  videos: {
    id: string;
    title: string;
    thumbnail_url: string | null;
    views: number;
  }[] | null;
};

export default function HistoryPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadHistory() {
    if (!user) {
      setHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("watch_history")
      .select("video_id, watched_at, videos(id, title, thumbnail_url, views)")
      .eq("user_id", user.id)
      .order("watched_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setHistory((data ?? []) as HistoryRow[]);
      setMessage("");
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadHistory();
  }, [user?.id]);

  async function removeVideo(videoId: string) {
    if (!user) return;
    const { error } = await supabase
      .from("watch_history")
      .delete()
      .eq("user_id", user.id)
      .eq("video_id", videoId);

    if (error) setMessage(error.message);
    else setHistory((items) => items.filter((item) => item.video_id !== videoId));
  }

  async function clearHistory() {
    if (!user) return;
    const { error } = await supabase
      .from("watch_history")
      .delete()
      .eq("user_id", user.id);

    if (error) setMessage(error.message);
    else {
      setHistory([]);
      setMessage("Watch history cleared.");
    }
  }

  return (
    <main className="page history-page">
      <div className="panel history-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h1>Watch History</h1>
          {user && history.length > 0 && (
            <button className="secondary history-clear" onClick={clearHistory}>
              Clear All History
            </button>
          )}
        </div>

        {!user && <p>Please log in to view your watch history.</p>}
        {loading && user && <p>Loading history...</p>}
        {message && <p className="notice">{message}</p>}

        {!loading && user && history.length === 0 && (
          <p className="muted">No watch history yet. Videos you watch will appear here.</p>
        )}

        <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
          {history.map((item) => { const video = item.videos?.[0]; return video && (
            <div className="history-item" key={item.video_id} style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
              <Link href={`/watch/${item.video_id}`} style={{ width: 150, flexShrink: 0 }}>
                {video.thumbnail_url ? (
                  <img
                    src={video.thumbnail_url}
                    alt={video.title}
                    style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 10 }}
                  />
                ) : (
                  <div className="thumb-placeholder">▶</div>
                )}
              </Link>
              <div style={{ flex: 1, minWidth: 140 }}>
                <Link href={`/watch/${item.video_id}`}>
                  <strong>{video.title}</strong>
                </Link>
                <p className="muted">{video.views} views</p>
                <p className="muted">Watched: {new Date(item.watched_at).toLocaleString()}</p>
              </div>
              <button className="secondary history-remove" onClick={() => removeVideo(item.video_id)}>
                Remove
              </button>
            </div>
          ); })}
        </div>
      </div>
    </main>
  );
}
