import Link from "next/link";
import type { Video } from "@/lib/types";

export default function VideoCard({ video }: { video: Video }) {
  const channelName = video.profiles?.display_name || "NEW WORLD creator";
  return (
    <article className="video-card">
      <Link href={`/watch/${video.id}`} className="thumb-wrap">
        {video.thumbnail_url ? <img className="thumb" src={video.thumbnail_url} alt={video.title} /> : <div className="thumb-placeholder">▶</div>}
        <span className="play-overlay">▶</span>
      </Link>
      <div className="video-meta">
        <div className="mini-avatar">{channelName[0]?.toUpperCase() || "N"}</div>
        <div>
          <Link href={`/watch/${video.id}`} className="video-title">{video.title}</Link>
          <Link href={`/channel/${video.user_id}`} className="muted channel-link">{channelName}</Link>
          <p className="muted">{video.views ?? 0} views · {new Date(video.created_at).toLocaleDateString()}</p>
        </div>
      </div>
    </article>
  );
}
