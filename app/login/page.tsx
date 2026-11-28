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
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMessage(error.message);
    else router.replace("/");
  }

  return <main className="page"><form className="form-card" onSubmit={submit}>
    <h1>Welcome back</h1><p className="muted">Sign in to NEW WORLD</p>
    <label>Email</label><input className="field" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
    <label>Password</label><input className="field" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
    <button className="primary" disabled={busy}>{busy ? "Signing in…" : "LOG IN"}</button>
    {message && <p className="notice">{message}</p>}
    <p className="muted">New here? <Link href="/signup">Create an account</Link></p>
    <Link href="/forgot-password">Forgot password?</Link>
  </form></main>;
}
