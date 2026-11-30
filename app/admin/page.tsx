"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import AdminVideoManagement from "@/components/AdminVideoManagement";
import AdminAnalytics from "@/components/AdminAnalytics";

type Withdrawal = {
  id: string;
  user_id: string;
  display_name: string | null;
  email: string | null;
  amount: number | string;
  currency: string;
  description: string | null;
  status: string;
  created_at: string;
};

type AdminUser = {
  id: string;
  display_name: string | null;
  email: string | null;
  role: string;
  created_at: string;
};

export default function AdminPage() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [items, setItems] = useState<Withdrawal[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [earningAmount, setEarningAmount] = useState("");
  const [earningDescription, setEarningDescription] = useState("");

  async function loadRequests() {
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    setIsAdmin(true);

    const [withdrawalsResult, usersResult] = await Promise.all([
      supabase.rpc("admin_get_withdrawals"),
      supabase.rpc("admin_get_users")
    ]);

    if (withdrawalsResult.error) {
      setMessage(withdrawalsResult.error.message);
    } else {
      setItems((withdrawalsResult.data ?? []) as Withdrawal[]);
    }

    if (usersResult.error) {
      setMessage(usersResult.error.message);
    } else {
      setUsers((usersResult.data ?? []) as AdminUser[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadRequests();
  }, [user]);

  async function updateStatus(id: string, status: string) {
    setBusyId(id);
    setMessage("");

    const { error } = await supabase.rpc("admin_update_withdrawal", {
      p_transaction_id: id,
      p_status: status
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Request status updated successfully.");
      await loadRequests();
    }

    setBusyId("");
  }

  async function addEarning() {
    const targetUserId = selectedUserId || users[0]?.id;
    const amount = Number(earningAmount);

    if (!targetUserId) {
      setMessage("Please select a creator.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0 || Math.round(amount * 100) !== amount * 100) {
      setMessage("Enter a valid amount with up to 2 decimal places.");
      return;
    }

    setBusyId("earning");
    setMessage("");

    const { error } = await supabase.rpc("admin_add_wallet_earning", {
      p_user_id: targetUserId,
      p_amount: amount,
      p_description: earningDescription.trim() || null
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Earning successfully added to creator wallet.");
      setEarningAmount("");
      setEarningDescription("");
      await loadRequests();
    }

    setBusyId("");
  }

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 20 }}>
      <h1>🛡️ NEW WORLD Admin Dashboard</h1>
      <p>Manage users and withdrawal requests.</p>

      {!user && <p>Please log in first.</p>}
      {loading && <p>Loading dashboard...</p>}

      {user && !loading && !isAdmin && (
        <p>Access denied. Admin permission required.</p>
      )}

      {isAdmin && (
        <>
          <section style={{ marginTop: 24 }}>
            <h2>👥 Users Management</h2>
            <p>Total Users: <strong>{users.length}</strong></p>

            {users.length === 0 && <p>No users found.</p>}

            {users.map(item => (
              <article key={item.id} style={{
                border: "1px solid #888",
                borderRadius: 12,
                padding: 16,
                marginBottom: 12
              }}>
                <h3>{item.display_name || "No name provided"}</h3>
                <p><strong>Email:</strong> {item.email || "Not available"}</p>
                <p><strong>Role:</strong> {item.role}</p>
                <p><strong>User ID:</strong> {item.id}</p>
                <small>
                  Joined: {new Date(item.created_at).toLocaleDateString()}
                </small>
              </article>
            ))}
          </section>


          <section style={{ marginTop: 32, border: "1px solid #888", borderRadius: 12, padding: 16 }}>
            <h2>➕ Add Creator Earnings</h2>
            <p>Manually add an approved earning to a creator wallet.</p>

            <label>Choose Creator</label>
            <select
              value={selectedUserId || users[0]?.id || ""}
              onChange={(e) => setSelectedUserId(e.target.value)}
              style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 14px" }}
            >
              {users.map(item => (
                <option key={item.id} value={item.id}>
                  {item.display_name || item.email || item.id} ({item.role})
                </option>
              ))}
            </select>

            <label>Amount (USD)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={earningAmount}
              onChange={(e) => setEarningAmount(e.target.value)}
              placeholder="Example: 1.00"
              style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 14px" }}
            />

            <label>Description (optional)</label>
            <input
              type="text"
              value={earningDescription}
              onChange={(e) => setEarningDescription(e.target.value)}
              placeholder="Admin Added Earning"
              style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 14px" }}
            />

            <button
              disabled={busyId === "earning" || users.length === 0}
              onClick={addEarning}
              style={{ padding: 12, background: "#16834a", color: "white", border: 0, borderRadius: 7 }}
            >
              {busyId === "earning" ? "Adding..." : "Add Earning"}
            </button>
          </section>

<AdminAnalytics />

          <AdminVideoManagement />

          <section style={{ marginTop: 32 }}>
            <h2>💰 Withdrawal Requests</h2>

            {items.length === 0 && (
              <p>No withdrawal requests found.</p>
            )}

            {items.map(item => (
              <article key={item.id} style={{
                border: "1px solid #888",
                borderRadius: 12,
                padding: 16,
                marginBottom: 14
              }}>
                <h3>{item.currency} {Number(item.amount).toFixed(2)}</h3>
                <p><strong>Name:</strong> {item.display_name || "Not provided"}</p>
                <p><strong>Email:</strong> {item.email || "Not available"}</p>
                <p><strong>User ID:</strong> {item.user_id}</p>
                <p><strong>Status:</strong> {item.status}</p>
                <p>{item.description}</p>
                <small>{new Date(item.created_at).toLocaleString()}</small>

                {item.status === "pending" && (
                  <div style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                    marginTop: 14
                  }}>
                    <button
                      disabled={busyId === item.id}
                      onClick={() => updateStatus(item.id, "approved")}
                      style={{
                        padding: 10,
                        background: "#16834a",
                        color: "white",
                        border: 0,
                        borderRadius: 7
                      }}
                    >
                      Approve
                    </button>

                    <button
                      disabled={busyId === item.id}
                      onClick={() => updateStatus(item.id, "rejected")}
                      style={{
                        padding: 10,
                        background: "#bd3030",
                        color: "white",
                        border: 0,
                        borderRadius: 7
                      }}
                    >
                      Reject
                    </button>
                  </div>
                )}

                {item.status === "approved" && (
                  <button
                    disabled={busyId === item.id}
                    onClick={() => updateStatus(item.id, "paid")}
                    style={{
                      padding: 10,
                      marginTop: 14,
                      background: "#1769d2",
                      color: "white",
                      border: 0,
                      borderRadius: 7
                    }}
                  >
                    Mark as Paid
                  </button>
                )}
              </article>
            ))}
          </section>
        </>
      )}

      {message && <p role="status">{message}</p>}
    </main>
  );
}
