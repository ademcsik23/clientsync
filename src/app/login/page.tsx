"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (error) {
      setError("Wrong email or password.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="login">
      <div className="card login-card">
        <div className="brand brand-large">
          <span className="brand-mark">▶</span> ClientSync
        </div>
        {/* A tiny "tape strip": what the app does, before you even log in */}
        <div className="login-tape" aria-hidden="true">
          <div className="login-track">
            <span className="login-marker" style={{ left: "22%" }} />
            <span className="login-marker" style={{ left: "51%" }} />
            <span className="login-marker" style={{ left: "78%" }} />
          </div>
          <div className="login-note">
            <span className="login-note-time">0:14</span> Brace before you pull
          </div>
        </div>
        <p className="subtitle">
          Form-check videos and feedback pinned to the exact moment. Log in to send or review check-ins.
        </p>

      <form className="login-form" onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Email"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-label="Password"
          required
        />
        <button type="submit" className="primary" disabled={loading}>
          {loading ? "Logging in…" : "Log in"}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      </div>
    </main>
  );
}
