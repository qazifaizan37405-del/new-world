"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

export default function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setDisplayName(profile?.display_name || "");
    setBio(profile?.bio || "");
  }, [profile]);

  async function saveProfile() {
    if (!user) {
      setMessage("Please log in first.");
      return;
    }

    if (!displayName.trim()) {
      setMessage("Display name cannot be empty.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      let avatarUrl = profile?.avatar_url || null;

      if (avatarFile) {
        const extension = avatarFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${user.id}/${`${Date.now()}-${Math.random().toString(36).slice(2)}`}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, avatarFile, {
            contentType: avatarFile.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        avatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim(),
          bio: bio.trim(),
          avatar_url: avatarUrl,
        })
        .eq("id", user.id);

      if (error) throw error;

      await refreshProfile();
      setAvatarFile(null);
      setMessage("Profile updated successfully!");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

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
        <h2>Edit Profile</h2>
        <p className="muted">Update your creator name, bio and profile picture.</p>

        {profile?.avatar_url && (
          <img
            src={profile.avatar_url}
            alt="Profile"
            style={{ width: 90, height: 90, borderRadius: "50%", objectFit: "cover", marginBottom: 12 }}
          />
        )}

        <label style={{ display: "block", marginBottom: 8 }}>Display Name</label>
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={60}
          placeholder="Your creator name"
          style={{ width: "100%", padding: 12, marginBottom: 14, borderRadius: 8 }}
        />

        <label style={{ display: "block", marginBottom: 8 }}>Bio</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Tell viewers about yourself..."
          style={{ width: "100%", padding: 12, marginBottom: 14, borderRadius: 8 }}
        />

        <label style={{ display: "block", marginBottom: 8 }}>Profile Picture</label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0] || null;

            if (file && file.size > 5 * 1024 * 1024) {
              setMessage("Image must be smaller than 5 MB.");
              e.target.value = "";
              setAvatarFile(null);
              return;
            }

            setMessage("");
            setAvatarFile(file);
          }}
          style={{ display: "block", marginBottom: 16 }}
        />

        <button className="primary" onClick={saveProfile} disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </button>

        {message && <p className="muted" style={{ marginTop: 12 }}>{message}</p>}
      </section>

      <section className="panel">
        <h2>Profile settings</h2>
        <p className="muted">Open your public creator profile.</p>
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
