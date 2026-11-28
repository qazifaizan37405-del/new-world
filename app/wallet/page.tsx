"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

type Transaction = {
  id: string;
  amount: number | string;
  currency: string;
  transaction_type: string;
  description: string | null;
  status: string;
  created_at: string;
};

export default function WalletPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadWallet(userId: string) {
    const { data, error } = await supabase
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setTransactions((data ?? []) as Transaction[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (user) {
      void loadWallet(user.id);
    } else {
      setLoading(false);
    }
  }, [user]);

  const earnings = transactions
    .filter(t => t.transaction_type === "earning" &&
      ["approved", "paid"].includes(t.status))
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const withdrawals = transactions
    .filter(t => t.transaction_type === "withdrawal" &&
      ["pending", "approved", "paid"].includes(t.status))
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = earnings - withdrawals;

  async function requestWithdrawal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0 || value > balance) {
      setMessage("Please enter a valid amount within your available balance.");
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.rpc("request_wallet_withdrawal", {
      p_amount: value
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Withdrawal request submitted successfully! Status: Pending.");
      setAmount("");
      await loadWallet(user!.id);
    }

    setSubmitting(false);
  }

  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 20 }}>
      <h1>💰 NEW WORLD Wallet</h1>
      <p>Your earnings and payment history.</p>

      {!user && <p>Please log in to view your wallet.</p>}

      {user && (
        <>
          <section style={{
            background: "#182b45",
            color: "white",
            padding: 24,
            borderRadius: 14,
            marginTop: 20
          }}>
            <p>Available Balance</p>
            <h1>${balance.toFixed(2)}</h1>
            <p>Total Approved Earnings: ${earnings.toFixed(2)}</p>
            <p>Withdrawals: ${withdrawals.toFixed(2)}</p>
          </section>

          <section style={{
            marginTop: 25,
            padding: 18,
            border: "1px solid #888",
            borderRadius: 12
          }}>
            <h2>Request Withdrawal</h2>
            <p>Enter the amount you want to withdraw.</p>

            <form onSubmit={requestWithdrawal}>
              <input
                type="number"
                min="0.01"
                step="0.01"
                max={Math.max(0, balance)}
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="Enter amount in USD"
                required
                style={{
                  width: "100%",
                  padding: 12,
                  borderRadius: 8,
                  marginBottom: 12,
                  border: "1px solid #888"
                }}
              />

              <button
                type="submit"
                disabled={submitting || balance <= 0}
                style={{
                  padding: "12px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "#1769d2",
                  color: "white",
                  cursor: "pointer",
                  opacity: submitting || balance <= 0 ? 0.5 : 1
                }}
              >
                {submitting ? "Submitting..." : "Submit Withdrawal Request"}
              </button>
            </form>
          </section>

          <section style={{ marginTop: 25 }}>
            <h2>Transaction History</h2>

            {loading && <p>Loading wallet...</p>}

            {!loading && transactions.length === 0 && (
              <p>No transactions yet. Your earnings will appear here when recorded.</p>
            )}

            {transactions.map(item => (
              <article key={item.id} style={{
                border: "1px solid #888",
                borderRadius: 10,
                padding: 14,
                marginBottom: 12
              }}>
                <h3>
                  {item.transaction_type === "earning" ? "🟢 Earning" : "🔵 Withdrawal"}
                </h3>
                <p><strong>Amount:</strong> {item.currency} {Number(item.amount).toFixed(2)}</p>
                <p><strong>Status:</strong> {item.status}</p>
                <p>{item.description}</p>
                <small>{new Date(item.created_at).toLocaleString()}</small>
              </article>
            ))}
          </section>
        </>
      )}

      {message && <p role="status">{message}</p>}
    </main>
  );
}
