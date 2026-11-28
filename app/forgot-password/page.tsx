"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    setMessage(error ? error.message : "If the email exists, a password reset link has been sent.");
  }

  return <main className="page"><form className="form-card" onSubmit={submit}>
    <h1>Reset password</h1><p className="muted">We’ll email you a secure reset link.</p>
    <label>Email</label><input className="field" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
    <button className="primary" disabled={busy}>{busy ? "Sending…" : "SEND RESET LINK"}</button>
    {message && <p className="notice">{message}</p>}<p><Link href="/login">Back to login</Link></p>
  </form></main>;
}
