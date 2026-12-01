"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setBusy(false);
    setMessage(
      error
        ? error.message
        : "If the email exists, a password reset link has been sent."
    );
  }

  return (
    <main className="reset-page">
      <video
        className="reset-video"
        autoPlay
        muted
        loop
        playsInline
        src="/reset.mp4"
      />

      <div className="reset-overlay" />

      <form className="reset-card" onSubmit={submit}>
        <Link href="/login" className="back-link">← Back to Login</Link>

        <div className="reset-logo">NW</div>
        <h1>NEW WORLD</h1>
        <p className="tagline">YOUR WORLD. YOUR VIDEOS. YOUR COMMUNITY.</p>

        <div className="lock-icon">🔐</div>

        <h2>Forgot Password?</h2>
        <p className="description">
          No worries! Enter your email address and we'll send you a secure
          link to reset your password.
        </p>

        <label htmlFor="reset-email">Email Address</label>
        <input
          id="reset-email"
          type="email"
          placeholder="Enter your email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <button type="submit" disabled={busy}>
          {busy ? "SENDING..." : "SEND RESET LINK"}
        </button>

        {message && <p className="reset-message">{message}</p>}

        <div className="reset-divider"><span>OR</span></div>

        <p className="security-note">
          🔒 Your account security is important to us.
        </p>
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
        .back-link {
          display: block;
          text-align: left;
          color: #d8c6ff;
          text-decoration: none;
          font-size: 14px;
          margin-bottom: 22px;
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
