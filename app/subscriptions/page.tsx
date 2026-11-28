"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import type { Video } from "@/lib/types";
import VideoCard from "@/components/VideoCard";

export default function SubscriptionsPage() {
  const { user, loading: authLoading } = useAuth();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadVideos() {
      if (authLoading) return;

      if (!user) {
        setVideos([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      const { data: subscriptions, error: subscriptionError } =
        await supabase
          .from("subscriptions")
          .select("channel_id")
          .eq("subscriber_id", user.id);

      if (!active) return;

      if (subscriptionError) {
        setError(subscriptionError.message);
        setLoading(false);
        return;
      }

      const channelIds = (subscriptions ?? []).map(item => item.channel_id);

      if (channelIds.length === 0) {
        setVideos([]);
        setLoading(false);
        return;
      }

      const { data, error: videoError } = await supabase
        .from("videos")
        .select("*, profiles!videos_user_id_fkey(display_name, avatar_url)")
        .in("user_id", channelIds)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (videoError) {
        setError(videoError.message);
      } else {
        setVideos((data as Video[]) ?? []);
      }

      setLoading(false);
    }

    void loadVideos();

    return () => {
      active = false;
    };
  }, [user?.id, authLoading]);

  return (
    <main className="page">
      <div className="section-head">
        <h1>Subscriptions</h1>
        <span className="muted">{videos.length} videos</span>
      </div>

      {authLoading || loading ? (
        <div className="empty">Loading subscriptions...</div>
      ) : !user ? (
        <div className="empty">Please log in to see your subscriptions.</div>
      ) : error ? (
        <div className="empty">Could not load subscriptions: {error}</div>
      ) : videos.length > 0 ? (
        <div className="video-grid">
          {videos.map(video => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      ) : (
        <div className="empty">
          No videos from your subscribed channels yet.
        </div>
      )}
    </main>
  );
}
