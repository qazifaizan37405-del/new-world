"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
    } else {
      router.replace("/");
    }
  }

  return (
    <main className="login-screen">
      <video
        className="login-video"
        autoPlay
        muted
        loop
        playsInline
      >
        <source src="/login_signup.mp4" type="video/mp4" />
      </video>

      <div className="login-overlay" />

      <form className="glass-card" onSubmit={submit}>
        <h2 className="brand-name">NEW WORLD</h2>

        <h1>Welcome back</h1>
        <p className="login-subtitle">Sign in to NEW WORLD</p>

        <div className="floating-field">
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder=" "
          />
          <label htmlFor="email">Email</label>
        </div>

        <div className="floating-field">
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder=" "
          />
          <label htmlFor="password">Password</label>
        </div>

        <button className="login-button" disabled={busy}>
          {busy ? "Signing in..." : "LOG IN"}
        </button>

        {message && <p className="login-error">{message}</p>}

        <p className="register-text">
          New here? <Link href="/signup">Create an account</Link>
        </p>

        <Link className="forgot-link" href="/forgot-password">
          Forgot password?
        </Link>
      </form>

      <style jsx>{`
        .login-screen {
          min-height: 100svh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          position: relative;
          overflow: hidden;
          background: #101329;
        }

        .login-video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .login-overlay {
          position: absolute;
          inset: 0;
          background: rgba(8, 8, 30, 0.25);
        }

        .glass-card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 360px;
          padding: 35px 30px;
          border-radius: 22px;
          color: #fff;
          text-align: center;
          background: rgba(255, 255, 255, 0.15);
          backdrop-filter: blur(15px);
          -webkit-backdrop-filter: blur(15px);
          border: 1.5px solid rgba(255, 255, 255, 0.4);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        }

        .brand-name {
          font-size: 23px;
          font-weight: 700;
          letter-spacing: 2px;
          margin-bottom: 25px;
        }

        h1 {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 5px;
        }

        .login-subtitle {
          font-size: 13px;
          opacity: 0.9;
          margin-bottom: 28px;
        }

        .floating-field {
          position: relative;
          height: 52px;
          margin-bottom: 27px;
          border-bottom: 2px solid white;
          text-align: left;
        }

        .floating-field input {
          width: 100%;
          height: 100%;
          padding: 12px 5px 0;
          color: white;
          font-size: 15px;
          background: transparent;
          border: none;
          outline: none;
        }

        .floating-field label {
          position: absolute;
          left: 5px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 14px;
          pointer-events: none;
          transition: 0.3s;
        }

        .floating-field input:focus ~ label,
        .floating-field input:not(:placeholder-shown) ~ label {
          top: 0;
          font-size: 11px;
        }

        .login-button {
          width: 100%;
          height: 46px;
          margin-top: 8px;
          border: none;
          border-radius: 40px;
          background: white;
          color: #111;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.3s;
        }

        .login-button:hover {
          transform: scale(1.03);
          opacity: 0.9;
        }

        .login-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .login-error {
          color: #ffe0e0;
          font-size: 12px;
          margin-top: 12px;
        }

        .register-text {
          font-size: 12px;
          margin-top: 23px;
        }

        .register-text a,
        .forgot-link {
          color: white;
          font-weight: 700;
          text-decoration: none;
        }

        .forgot-link {
          display: inline-block;
          margin-top: 14px;
          font-size: 12px;
        }

        @media (max-width: 360px) {
          .glass-card {
            padding: 30px 22px;
          }

          h1 {
            font-size: 25px;
          }
        }
      `}</style>
    </main>
  );
}
