"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

export default function Header() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  function searchVideos(e: React.FormEvent) {
    e.preventDefault();
    router.push("/?q=" + encodeURIComponent(query));
    setSearchOpen(false);
  }

  return (
    <header className="nw-header">
      <div className="nw-top-row">
        <Link href="/" className="brand">
          <img src="/brand-logo.jpg" alt="NEW WORLD" />
          <span>NEW WORLD</span>
        </Link>

        <div className="nw-icons">
          <button
            className="header-icon search-animation"
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Search"
          >
            🔍
          </button>
          <Link className="header-icon settings-animation" href="/settings">
            ⚙️
          </Link>
          <Link className="header-icon notification-animation" href="/notifications">
            🔔
          </Link>
          <Link className="header-icon" href="/history" aria-label="Watch History">
            🕘
          </Link>
        </div>
      </div>

      {user && (
        <>
          <div className="nw-profile-row">
            <Link className="header-profile-photo" href={`/channel/${user.id}`}>
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" />
              ) : (
                <span>
                  {(profile?.display_name || user.email || "Q")[0].toUpperCase()}
                </span>
              )}
            </Link>
          </div>

          <div className="nw-bottom-row">
            <div className="header-profile-info">
              <strong>{profile?.display_name || "My channel"}</strong>
              <Link className="premium-small-link" href="/premium">
                ✦ Get Premium
              </Link>
            </div>

            <Link className="upload-link" href="/upload">
              ＋ Upload
            </Link>
          </div>
        </>
      )}

      {!user && (
        <div className="nw-bottom-row">
          <Link className="upload-link" href="/login">
            Sign in
          </Link>
        </div>
      )}

      {searchOpen && (
        <form className="search header-search-popup" onSubmit={searchVideos}>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos..."
          />
          <button aria-label="Search">⌕</button>
        </form>
      )}
    </header>
  );
}
