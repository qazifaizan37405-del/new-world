"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function prepareSession() {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
      const errorCode =
        url.searchParams.get("error_code") || hash.get("error_code");
      const errorDescription =
        url.searchParams.get("error_description") ||
        hash.get("error_description");

      if (errorCode) {
        if (active) {
          setMessage(errorDescription || "Reset link expired or invalid. Request a new link.");
        }
        return;
      }

      const code = url.searchParams.get("code");

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) setMessage(error.message);
          return;
        }
        url.searchParams.delete("code");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      }

      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setMessage(error.message);
      } else if (data.session) {
        setSessionReady(true);
        setMessage("");
      } else {
        setMessage("Reset session missing or expired. Please request a new reset link.");
      }
    }

    prepareSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (active && (event === "PASSWORD_RECOVERY" || session)) {
          setSessionReady(true);
          setMessage("");
        }
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!sessionReady) {
      setMessage("Please open a valid password reset email link first.");
      return;
    }

    setBusy(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({ password });

    setBusy(false);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Password updated successfully. Redirecting to login...");
      setTimeout(() => router.replace("/login"), 1500);
    }
  }

  return (
    <main className="reset-page">
      <video className="reset-video" autoPlay muted loop playsInline src="/reset.mp4" />
      <div className="reset-overlay" />

      <form className="reset-card" onSubmit={submit}>
        <div className="reset-logo">NW</div>
        <h1>NEW WORLD</h1>
        <p className="tagline">YOUR WORLD. YOUR VIDEOS. YOUR COMMUNITY.</p>

        <div className="lock-icon">🔐</div>
        <h2>Choose a new password</h2>
        <p className="description">
          Create a new secure password for your NEW WORLD account.
        </p>

        <label htmlFor="new-password">New password</label>
        <input
          id="new-password"
          type="password"
          placeholder="Enter new password"
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button type="submit" disabled={busy || !sessionReady}>
          {busy ? "SAVING..." : "UPDATE PASSWORD"}
        </button>

        {message && <p className="reset-message">{message}</p>}

        <div className="reset-divider"><span>SECURE ACCOUNT</span></div>
        <p className="security-note">🔒 Your account security is important to us.</p>
      </form>

      <style jsx>{`
        .reset-page {
          min-height: 100svh;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          overflow: hidden;
          background: #08051b;
          color: white;
        }
        .reset-video {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          z-index: 0;
        }
        .reset-overlay {
          position: fixed;
          inset: 0;
          z-index: 1;
          background: linear-gradient(135deg, rgba(8,5,30,.28), rgba(10,4,35,.48));
        }
        .reset-card {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 440px;
          padding: 30px 28px;
          border: 1px solid rgba(210,190,255,.3);
          border-radius: 24px;
          background: rgba(20,13,48,.48);
          backdrop-filter: blur(15px);
          -webkit-backdrop-filter: blur(15px);
          box-shadow: 0 0 45px rgba(130,65,255,.2);
          text-align: center;
        }
        .reset-logo {
          width: 54px;
          height: 54px;
          margin: 0 auto 10px;
          display: grid;
          place-items: center;
          border-radius: 16px;
          background: linear-gradient(135deg,#9b5cff,#5425c9);
          font-size: 21px;
          font-weight: 900;
          box-shadow: 0 0 24px rgba(155,92,255,.5);
        }
        h1 {
          margin: 0;
          font-size: 25px;
          letter-spacing: 3px;
        }
        .tagline {
          margin: 7px 0 23px;
          color: #c8b7ef;
          font-size: 9px;
          letter-spacing: 1.5px;
        }
        .lock-icon {
          font-size: 38px;
          margin-bottom: 10px;
        }
        h2 {
          margin: 0 0 10px;
          font-size: 23px;
        }
        .description {
          color: #ded7ef;
          font-size: 14px;
          line-height: 1.6;
          margin: 0 0 24px;
        }
        label {
          display: block;
          text-align: left;
          margin-bottom: 8px;
          font-size: 13px;
          color: #eee7ff;
        }
        input {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border-radius: 12px;
          border: 1px solid rgba(210,190,255,.35);
          outline: none;
          background: rgba(255,255,255,.09);
          color: white;
          font-size: 15px;
          margin-bottom: 17px;
        }
        input::placeholder { color: #c3bad5; }
        input:focus { border-color: #b68aff; }
        button {
          width: 100%;
          padding: 15px;
          border: 0;
          border-radius: 12px;
          background: linear-gradient(90deg,#a45cff,#6334dc);
          color: white;
          font-weight: 800;
          letter-spacing: 1px;
          cursor: pointer;
          box-shadow: 0 5px 22px rgba(130,65,255,.3);
        }
        button:disabled { opacity: .65; cursor: not-allowed; }
        .reset-message {
          margin: 15px 0 0;
          color: #eee5ff;
          font-size: 13px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .reset-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #c8b7ef;
          font-size: 11px;
          margin: 23px 0 16px;
        }
        .reset-divider::before, .reset-divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: rgba(220,205,255,.25);
        }
        .security-note {
          margin: 0;
          color: #d6cbed;
          font-size: 12px;
        }
        @media (max-width: 420px) {
          .reset-card { padding: 25px 20px; }
        }
      `}</style>
    </main>
  );
}
