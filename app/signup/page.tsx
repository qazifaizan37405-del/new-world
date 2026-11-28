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
    e.preventDefault(); setBusy(true); setMessage("");
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { display_name: name }, emailRedirectTo: `${window.location.origin}/login` },
    });
    setBusy(false);
    if (error) setMessage(error.message);
    else if (data.session) router.replace("/");
    else setMessage("Account created. Check your email and confirm your address before logging in.");
  }

  return <main className="page"><form className="form-card" onSubmit={submit}>
    <h1>Create your account</h1><p className="muted">Join the NEW WORLD community</p>
    <label>Display name</label><input className="field" required maxLength={60} value={name} onChange={e => setName(e.target.value)} />
    <label>Email</label><input className="field" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
    <label>Password</label><input className="field" type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
    <button className="primary" disabled={busy}>{busy ? "Creating…" : "SIGN UP"}</button>
    {message && <p className="notice">{message}</p>}
    <p className="muted">Already registered? <Link href="/login">Log in</Link></p>
  </form></main>;
}
