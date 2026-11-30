"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  created_at: string;
  is_short: boolean;
  creator_name?: string;
};

function getStoragePath(url: string | null, bucket: string) {
  if (!url) return null;

  try {
    const pathname = new URL(url).pathname;
    const marker = `/storage/v1/object/public/${bucket}/`;
    const index = pathname.indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}

export default function AdminVideoManagement() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");

  async function loadVideos() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("videos")
      .select("id,user_id,title,description,video_url,thumbnail_url,views,created_at,is_short")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as Video[];
    const userIds = [...new Set(rows.map((video) => video.user_id))];

    let names: Record<string, string> = {};

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id,display_name")
        .in("id", userIds);

      for (const profile of profiles ?? []) {
        names[profile.id] = profile.display_name || "Unknown creator";
      }
    }

    setVideos(rows.map((video) => ({
      ...video,
      creator_name: names[video.user_id] || "Unknown creator"
    })));

    setLoading(false);
  }

  useEffect(() => {
    void loadVideos();
  }, []);

  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const matchesSearch = video.title.toLowerCase().includes(search.toLowerCase());
      const matchesFilter =
        filter === "all" ||
        (filter === "shorts" && video.is_short) ||
        (filter === "normal" && !video.is_short);

      return matchesSearch && matchesFilter;
    });
  }, [videos, search, filter]);

  function startEditing(video: Video) {
    setEditingId(video.id);
    setEditTitle(video.title);
    setEditDescription(video.description || "");
    setMessage("");
  }

  async function saveEdit(id: string) {
    if (!editTitle.trim() || editTitle.trim().length > 120) {
      setMessage("Title must be between 1 and 120 characters.");
      return;
    }

    setBusyId(id);
    setMessage("");

    const { error } = await supabase.rpc("admin_update_video", {
      p_video_id: id,
      p_title: editTitle.trim(),
      p_description: editDescription.trim() || null
    });

    if (error) {
      setMessage(error.message);
    } else {
      setVideos((current) =>
        current.map((video) =>
          video.id === id
            ? { ...video, title: editTitle.trim(), description: editDescription.trim() || null }
            : video
        )
      );
      setEditingId("");
      setMessage("Video updated successfully.");
    }

    setBusyId("");
  }

  async function deleteVideo(video: Video) {
    const confirmed = window.confirm(
      `Delete "${video.title}" permanently? This will also delete its likes and comments.`
    );

    if (!confirmed) return;

    setBusyId(video.id);
    setMessage("");

    const { error } = await supabase.rpc("admin_delete_video", {
      p_video_id: video.id
    });

    if (error) {
      setMessage(error.message);
      setBusyId("");
      return;
    }

    setVideos((current) => current.filter((item) => item.id !== video.id));

    const videoPath = getStoragePath(video.video_url, "videos");
    const thumbnailPath = getStoragePath(video.thumbnail_url, "thumbnails");

    const cleanupResults = await Promise.all([
      videoPath
        ? supabase.storage.from("videos").remove([videoPath])
        : Promise.resolve({ error: null }),
      thumbnailPath
        ? supabase.storage.from("thumbnails").remove([thumbnailPath])
        : Promise.resolve({ error: null })
    ]);

    const cleanupError = cleanupResults.find((result) => result.error)?.error;

    setMessage(
      cleanupError
        ? `Video record deleted, but a storage file could not be deleted: ${cleanupError.message}`
        : "Video, thumbnail, likes and comments deleted successfully."
    );

    setBusyId("");
  }

  return (
    <section style={{ marginTop: 32, border: "1px solid #888", borderRadius: 12, padding: 16 }}>
      <h2>🎬 Video Management</h2>
      <p>Total videos: <strong>{videos.length}</strong></p>

      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search videos by title..."
        style={{ display: "block", width: "100%", padding: 10, margin: "12px 0" }}
      />

      <select
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        style={{ display: "block", width: "100%", padding: 10, marginBottom: 16 }}
      >
        <option value="all">All videos</option>
        <option value="normal">Normal videos</option>
        <option value="shorts">Shorts only</option>
      </select>

      {loading && <p>Loading videos...</p>}
      {!loading && filteredVideos.length === 0 && <p>No videos found.</p>}

      {filteredVideos.map((video) => (
        <article
          key={video.id}
          style={{ border: "1px solid #888", borderRadius: 10, padding: 14, marginBottom: 14 }}
        >
          <h3>{video.title}</h3>
          <p><strong>Creator:</strong> {video.creator_name}</p>
          <p><strong>Type:</strong> {video.is_short ? "Short" : "Normal video"}</p>
          <p><strong>Views:</strong> {Number(video.views).toLocaleString()}</p>
          <p><strong>Uploaded:</strong> {new Date(video.created_at).toLocaleString()}</p>

          {editingId === video.id ? (
            <div>
              <label>Video title</label>
              <input
                value={editTitle}
                maxLength={120}
                onChange={(event) => setEditTitle(event.target.value)}
                style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 14px" }}
              />

              <label>Description</label>
              <textarea
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                rows={4}
                style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 14px" }}
              />

              <button
                disabled={busyId === video.id}
                onClick={() => void saveEdit(video.id)}
                style={{ padding: 10, marginRight: 8 }}
              >
                {busyId === video.id ? "Saving..." : "Save Changes"}
              </button>

              <button
                disabled={busyId === video.id}
                onClick={() => setEditingId("")}
                style={{ padding: 10 }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <p>{video.description || "No description"}</p>
              <button
                disabled={!!busyId}
                onClick={() => startEditing(video)}
                style={{ padding: 10, marginRight: 8 }}
              >
                Edit
              </button>

              <button
                disabled={!!busyId}
                onClick={() => void deleteVideo(video)}
                style={{ padding: 10, background: "#bd3030", color: "white", border: 0, borderRadius: 6 }}
              >
                {busyId === video.id ? "Deleting..." : "Delete"}
              </button>
            </>
          )}
        </article>
      ))}

      {message && <p role="status">{message}</p>}
    </section>
  );
}
