"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
    } else if (data.session) {
      router.replace("/");
    } else {
      setMessage(
        "Account created. Check your email and confirm your address before logging in."
      );
    }
  }

  return (
    <main className="signup-screen">
      <video className="signup-video" autoPlay muted loop playsInline>
        <source src="/login_signup.mp4" type="video/mp4" />
      </video>

      <div className="signup-overlay" />

      <form className="glass-card" onSubmit={submit}>
        <h2 className="brand-name">NEW WORLD</h2>
        <h1>Create your account</h1>
        <p className="subtitle">Join the NEW WORLD community</p>

        <div className="floating-field">
          <input
            id="display-name"
            type="text"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder=" "
          />
          <label htmlFor="display-name">Display Name</label>
        </div>

        <div className="floating-field">
          <input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder=" "
          />
          <label htmlFor="signup-email">Email</label>
        </div>

        <div className="floating-field">
          <input
            id="signup-password"
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder=" "
          />
          <label htmlFor="signup-password">Password</label>
        </div>

        <button className="signup-button" disabled={busy}>
          {busy ? "Creating..." : "SIGN UP"}
        </button>

        {message && <p className="signup-message">{message}</p>}

        <p className="register-text">
          Already registered? <Link href="/login">Log in</Link>
        </p>
      </form>

      <style jsx>{`
        .signup-screen {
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

        .signup-video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .signup-overlay {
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
          color: white;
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
          margin-bottom: 20px;
        }

        h1 {
          font-size: 25px;
          font-weight: 700;
          margin-bottom: 5px;
        }

        .subtitle {
          font-size: 12px;
          margin-bottom: 25px;
          opacity: 0.9;
        }

        .floating-field {
          position: relative;
          height: 50px;
          margin-bottom: 24px;
          border-bottom: 2px solid white;
          text-align: left;
        }

        .floating-field input {
          width: 100%;
          height: 100%;
          padding: 12px 5px 0;
          color: white;
          font-size: 14px;
          background: transparent;
          border: none;
          outline: none;
        }

        .floating-field label {
          position: absolute;
          left: 5px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 13px;
          pointer-events: none;
          transition: 0.3s;
        }

        .floating-field input:focus ~ label,
        .floating-field input:not(:placeholder-shown) ~ label {
          top: 0;
          font-size: 11px;
        }

        .signup-button {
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

        .signup-button:hover {
          transform: scale(1.03);
          opacity: 0.9;
        }

        .signup-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .signup-message {
          font-size: 12px;
          margin-top: 13px;
          overflow-wrap: anywhere;
        }

        .register-text {
          font-size: 12px;
          margin-top: 23px;
        }

        .register-text a {
          color: white;
          font-weight: 700;
          text-decoration: none;
        }

        @media (max-width: 360px) {
          .glass-card {
            padding: 30px 22px;
          }
        }
      `}</style>
    </main>
  );
}
