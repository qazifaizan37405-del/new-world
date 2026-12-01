"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

function uploadWithProgress(file: File, objectPath: string, token: string, onProgress: (n: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/videos/${objectPath.split("/").map(encodeURIComponent).join("/")}`;
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100));
    };
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.responseText || `Upload failed (${xhr.status})`));
    xhr.onerror = () => reject(new Error("Network error while uploading."));
    xhr.send(file);
  });
}

export default function UploadPage() {
  const { user, session, loading } = useAuth();
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isShort, setIsShort] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!thumbnail) {
      setThumbnailPreview("");
      return;
    }
    const url = URL.createObjectURL(thumbnail);
    setThumbnailPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbnail]);

  if (!loading && !user) return <main className="page"><div className="empty">Please <a href="/login">log in</a> to upload videos.</div></main>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !user || !session) return;
    setBusy(true);
    setMessage("");
    setProgress(0);

    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const path = `${user.id}/${`${Date.now()}-${Math.random().toString(36).slice(2)}`}.${ext}`;
      await uploadWithProgress(file, path, session.access_token, setProgress);
      const { data: publicData } = supabase.storage.from("videos").getPublicUrl(path);

      let thumbnailUrl: string | null = null;

      if (thumbnail) {
        const imageExt = thumbnail.name.split(".").pop()?.toLowerCase() || "jpg";
        const imagePath = `${user.id}/${`${Date.now()}-${Math.random().toString(36).slice(2)}`}.${imageExt}`;
        const { error: imageError } = await supabase.storage
          .from("thumbnails")
          .upload(imagePath, thumbnail, {
            contentType: thumbnail.type,
            upsert: false,
          });

        if (imageError) throw imageError;

        thumbnailUrl = supabase.storage.from("thumbnails").getPublicUrl(imagePath).data.publicUrl;
      }

      const { error } = await supabase.from("videos").insert({
        user_id: user.id,
        title,
        description,
        video_url: publicData.publicUrl,
        thumbnail_url: thumbnailUrl,
        is_short: isShort,
      });

      if (error) throw error;

      setMessage("Video uploaded successfully!");
      router.push("/");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <form className="form-card" onSubmit={submit}>
        <h1>Upload a video</h1>
        <p className="muted">MP4, WebM, or MOV. Large uploads may take time.</p>

        <label>Video title</label>
        <input className="field" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} />

        <label>Description</label>
        <textarea className="field" rows={4} value={description} onChange={e => setDescription(e.target.value)} />

        <label>Video type</label>
        <select className="field" value={isShort ? "short" : "normal"} onChange={e => setIsShort(e.target.value === "short")}>
          <option value="normal">Normal Video</option>
          <option value="short">Short Video (Shorts)</option>
        </select>

        <label>Video file</label>
        <input className="field" type="file" accept="video/mp4,video/webm,video/quicktime" required onChange={e => setFile(e.target.files?.[0] ?? null)} />

        <label>Thumbnail image (optional)</label>
        <input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setThumbnail(e.target.files?.[0] ?? null)} />

        {thumbnailPreview && (
          <div style={{ marginBottom: 18 }}>
            <p className="muted">Thumbnail preview</p>
            <img
              src={thumbnailPreview}
              alt="Selected video thumbnail preview"
              style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 12, border: "1px solid #61202a" }}
            />
          </div>
        )}

        {busy && (
          <>
            <div className="progress"><div style={{ width: `${progress}%` }} /></div>
            <p className="muted">{progress}% uploaded</p>
          </>
        )}

        <button className="primary" disabled={busy || !file}>
          {busy ? "Uploading…" : "PUBLISH VIDEO"}
        </button>
        {message && <p className="notice">{message}</p>}
      </form>
    </main>
  );
}
