"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setMessage("Password updated. Redirecting to login…"); setTimeout(() => router.replace("/login"), 1200); }
  }

  return <main className="page"><form className="form-card" onSubmit={submit}>
    <h1>Choose a new password</h1>
    <label>New password</label><input className="field" type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
    <button className="primary" disabled={busy}>{busy ? "Saving…" : "UPDATE PASSWORD"}</button>
    {message && <p className="notice">{message}</p>}
  </form></main>;
}
