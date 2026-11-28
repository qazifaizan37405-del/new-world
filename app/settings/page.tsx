"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

export default function SettingsPage() {
  const { user, profile } = useAuth();
  const router = useRouter();

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <main className="page">
      <section className="hero">
        <div className="eyebrow">NEW WORLD ACCOUNT</div>
        <h1>Settings</h1>
        <p>Manage your account and creator profile.</p>
      </section>

      <section className="panel">
        <h2>Account</h2>
        <p className="muted">Email: {user?.email || "Not signed in"}</p>
        <p className="muted">Creator: {profile?.display_name || "NEW WORLD creator"}</p>
        <Link className="upload-link" href={`/channel/${user?.id || ""}`}>
          View my channel
        </Link>
      </section>

      <section className="panel">
        <h2>Profile settings</h2>
        <p className="muted">Your creator profile and account information.</p>
        <Link className="secondary" href={`/channel/${user?.id || ""}`}>
          Open creator profile
        </Link>
      </section>

      <section className="panel">
        <h2>Account actions</h2>
        <p className="muted">Sign out of your NEW WORLD account.</p>
        <button className="primary" onClick={logout}>Log out</button>
      </section>
    </main>
  );
}
