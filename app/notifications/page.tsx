"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

type Notification = {
  id: string;
  sender_id: string | null;
  type: string;
  video_id: string | null;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    async function loadNotifications() {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("recipient_id", user!.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setItems(data as Notification[]);

        await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("recipient_id", user!.id)
          .eq("is_read", false);
      }

      setLoading(false);
    }

    void loadNotifications();
  }, [user?.id]);

  if (!user) {
    return <main className="page"><div className="empty">Please log in to view notifications.</div></main>;
  }

  return (
    <main className="page">
      <section className="hero">
        <div className="eyebrow">NEW WORLD</div>
        <h1>🔔 Notifications</h1>
        <p>Your latest activity and updates.</p>
      </section>

      <section className="panel">
        {loading ? (
          <p className="muted">Loading notifications...</p>
        ) : items.length === 0 ? (
          <p className="muted">No notifications yet. Your updates will appear here!</p>
        ) : (
          items.map(item => (
            <div className="comment" key={item.id}>
              <strong>
                {item.type === "like" ? "❤️ Someone liked your video" :
                 item.type === "comment" ? "💬 Someone commented on your video" :
                 "🔔 Someone subscribed to your channel"}
              </strong>
              <p className="muted">{new Date(item.created_at).toLocaleString()}</p>
              {item.video_id && (
                <Link className="text-button" href={`/watch/${item.video_id}`}>
                  View video
                </Link>
              )}
              {item.sender_id && (
                <Link className="text-button" href={`/channel/${item.sender_id}`}>
                  View creator
                </Link>
              )}
            </div>
          ))
        )}
      </section>
    </main>
  );
}
