"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type TopVideo = {
  id: string;
  title: string;
  views: number;
  is_short: boolean;
};

type Stats = {
  users: number;
  videos: number;
  shorts: number;
  views: number;
  likes: number;
  comments: number;
  subscriptions: number;
  newUsers: number;
  newVideos: number;
};

const emptyStats: Stats = {
  users: 0,
  videos: 0,
  shorts: 0,
  views: 0,
  likes: 0,
  comments: 0,
  subscriptions: 0,
  newUsers: 0,
  newVideos: 0
};

export default function AdminAnalytics() {
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [topVideos, setTopVideos] = useState<TopVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const sevenDaysAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const [
      usersResult,
      videosResult,
      shortsResult,
      likesResult,
      commentsResult,
      subscriptionsResult,
      newUsersResult,
      newVideosResult,
      topVideosResult,
      allViewsResult
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("videos").select("id", { count: "exact", head: true }),
      supabase.from("videos").select("id", { count: "exact", head: true }).eq("is_short", true),
      supabase.from("likes").select("video_id", { count: "exact", head: true }),
      supabase.from("comments").select("id", { count: "exact", head: true }),
      supabase.from("subscriptions").select("subscriber_id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", sevenDaysAgo),
      supabase.from("videos").select("id", { count: "exact", head: true }).gte("created_at", sevenDaysAgo),
      supabase.from("videos").select("id,title,views,is_short").order("views", { ascending: false }).limit(5),
      supabase.from("videos").select("views")
    ]);

    const results = [
      usersResult, videosResult, shortsResult, likesResult,
      commentsResult, subscriptionsResult, newUsersResult,
      newVideosResult, topVideosResult, allViewsResult
    ];

    const failed = results.find((result) => result.error);

    if (failed?.error) {
      setMessage(failed.error.message);
      setLoading(false);
      return;
    }

    const totalViews = (allViewsResult.data ?? []).reduce(
      (sum, video) => sum + Number(video.views || 0),
      0
    );

    setStats({
      users: usersResult.count ?? 0,
      videos: videosResult.count ?? 0,
      shorts: shortsResult.count ?? 0,
      views: totalViews,
      likes: likesResult.count ?? 0,
      comments: commentsResult.count ?? 0,
      subscriptions: subscriptionsResult.count ?? 0,
      newUsers: newUsersResult.count ?? 0,
      newVideos: newVideosResult.count ?? 0
    });

    setTopVideos((topVideosResult.data ?? []) as TopVideo[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const cards = [
    ["Total Users", stats.users],
    ["Total Videos", stats.videos],
    ["Total Shorts", stats.shorts],
    ["Total Views", stats.views],
    ["Total Likes", stats.likes],
    ["Total Comments", stats.comments],
    ["Subscriptions", stats.subscriptions],
    ["New Users (7 days)", stats.newUsers],
    ["New Videos (7 days)", stats.newVideos]
  ];

  return (
    <section style={{
      marginTop: 32,
      border: "1px solid #888",
      borderRadius: 12,
      padding: 16
    }}>
      <h2>📊 Reports & Analytics</h2>
      <p>Live statistics from the NEW WORLD database.</p>

      <button
        onClick={() => void loadAnalytics()}
        disabled={loading}
        style={{ padding: 10, marginBottom: 16 }}
      >
        {loading ? "Loading..." : "Refresh Analytics"}
      </button>

      {loading && <p>Loading analytics...</p>}
      {message && <p role="alert">{message}</p>}

      {!loading && !message && (
        <>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 12
          }}>
            {cards.map(([label, value]) => (
              <article key={label} style={{
                border: "1px solid #888",
                borderRadius: 10,
                padding: 14
              }}>
                <p style={{ margin: "0 0 8px" }}>{label}</p>
                <strong style={{ fontSize: 24 }}>
                  {Number(value).toLocaleString()}
                </strong>
              </article>
            ))}
          </div>

          <h3 style={{ marginTop: 24 }}>🏆 Top 5 Most Viewed Videos</h3>

          {topVideos.length === 0 ? (
            <p>No videos available.</p>
          ) : (
            topVideos.map((video, index) => (
              <article key={video.id} style={{
                border: "1px solid #888",
                borderRadius: 8,
                padding: 12,
                marginBottom: 10
              }}>
                <strong>{index + 1}. {video.title}</strong>
                <p style={{ marginBottom: 0 }}>
                  {video.is_short ? "Short" : "Normal video"} ·{" "}
                  {Number(video.views).toLocaleString()} views
                </p>
              </article>
            ))
          )}
        </>
      )}
    </section>
  );
}
