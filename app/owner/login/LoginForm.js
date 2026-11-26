"use client";

/**
 * app/owner/login/LoginForm.js
 *
 * Client component: the actual login form.
 * Uses the browser Supabase client for signInWithPassword.
 * On success, the browser's cookies are updated by @supabase/ssr and
 * we redirect to /owner.
 */
import { useState } from "react";
import { getSupabaseBrowser } from "../../../lib/supabase-browser.js";

export default function LoginForm({ locale, t }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1. Try local owner authentication
      const res = await fetch("/api/owner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        window.location.href = "/owner";
        return;
      }
    } catch {
      // Continue to Supabase if endpoint fails
    }

    const supabase = getSupabaseBrowser();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setLoading(false);
      // Supabase returns "Invalid login credentials" for wrong email/password.
      if (
        authError.message?.includes("Invalid login") ||
        authError.message?.includes("invalid_credentials") ||
        authError.status === 400
      ) {
        setError(t.login.errorInvalid);
      } else {
        setError(t.login.errorGeneric);
      }
      return;
    }

    // Session cookie is set. Redirect to owner dashboard.
    // The layout will then check the owners table.
    window.location.href = "/owner";
  }

  const inputStyle = {
    display: "block",
    width: "100%",
    height: "48px",
    border: "2px solid var(--color-toner)",
    borderRadius: "var(--radius-btn)",
    padding: "0 12px",
    fontSize: "1rem",
    fontFamily: "var(--font-body)",
    background: "var(--color-sheet)",
    color: "var(--color-toner)",
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    fontFamily: "var(--font-body)",
    fontWeight: 500,
    fontSize: "0.875rem",
    marginBottom: "6px",
    color: "var(--color-toner)",
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div style={{ marginBottom: "16px" }}>
        <label htmlFor="email" style={labelStyle}>
          {t.login.email}
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
          disabled={loading}
        />
      </div>

      <div style={{ marginBottom: "24px" }}>
        <label htmlFor="password" style={labelStyle}>
          {t.login.password}
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
          disabled={loading}
        />
      </div>

      {error && (
        <p
          role="alert"
          aria-live="polite"
          style={{
            color: "var(--color-error)",
            fontSize: "0.875rem",
            margin: "0 0 16px",
          }}
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="hard-shadow"
        style={{
          display: "block",
          width: "100%",
          height: "48px",
          border: "2px solid var(--color-toner)",
          borderRadius: "var(--radius-btn)",
          background: "var(--color-riso-blue)",
          color: "#fff",
          fontFamily: "var(--font-body)",
          fontWeight: 700,
          fontSize: "1rem",
          cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.75 : 1,
        }}
      >
        {loading ? t.login.loggingIn : t.login.submit}
      </button>
    </form>
  );
}
