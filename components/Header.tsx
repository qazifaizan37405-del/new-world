"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

export default function Header() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState("");

  function searchVideos(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    router.push("/?q=" + encodeURIComponent(query.trim()));
  }

  return (
    <header className="nw-header nw-horizontal-header">
      <Link href="/" className="brand nw-horizontal-brand">
        <img src="/brand-logo.jpg" alt="NEW WORLD" />
        <span>NEW WORLD</span>
      </Link>

      <form className="nw-header-search" onSubmit={searchVideos}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search videos, creators..."
          aria-label="Search videos and creators"
        />
        <button type="submit" aria-label="Search">🔍</button>
      </form>

      <div
        className="nw-future-feature-slot"
        aria-label="Reserved space for future features"
        title="Future features"
      >
        <span>＋</span>
      </div>

      <div className="nw-header-actions">
        {user ? (
          <>
            <Link
              href="/notifications"
              className="header-icon nw-notification-button"
              aria-label="Notifications"
              title="Notifications"
            >
              🔔
            </Link>

            <Link className="premium-small-link" href="/premium">
              ✦ Premium
            </Link>

            <Link className="upload-link nw-upload-button" href="/upload">
              ＋ Upload
            </Link>

            <Link
              className="header-profile-photo nw-compact-profile"
              href={`/channel/${user.id}`}
              aria-label="My profile"
              title={profile?.display_name || "My profile"}
            >
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" />
              ) : (
                <span>
                  {(profile?.display_name || user.email || "Q")[0].toUpperCase()}
                </span>
              )}
            </Link>
          </>
        ) : (
          <Link className="upload-link nw-upload-button" href="/login">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
