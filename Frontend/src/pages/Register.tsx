import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { registerUser } from "../services/authService";

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!username || !password || !email || !fullName) {
      setError("Please complete all required fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      const normalizedUsername = username.trim();
      const normalizedFullName = fullName.trim();
      const normalizedEmail = email.trim();
      const normalizedPassword = password.trim();

      await registerUser({
        username: normalizedUsername,
        full_name: normalizedFullName,
        email: normalizedEmail,
        password: normalizedPassword,
      });

      setSuccess("Registration completed. Redirecting to login...");
      setTimeout(() => {
        navigate("/login", {
          state: {
            prefill: {
              username: normalizedUsername,
              password: normalizedPassword,
            },
          },
        });
      }, 1200);
    } catch (err: unknown) {
      if (axios.isAxiosError<{ message?: string; error?: string }>(err)) {
        setError(
          err.response?.data?.message ||
            err.response?.data?.error ||
            "Registration failed."
        );
      } else {
        setError("Registration failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell relative min-h-screen px-4 pb-8 pt-24 sm:px-6 sm:py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-6 lg:grid-cols-[0.92fr_1.08fr]">
        <section className="surface-strong stagger-enter rounded-3xl p-7 sm:p-8" style={{ animationDelay: "100ms" }}>
          <h2 className="text-3xl font-bold text-white">Create Account</h2>
          <p className="mt-1 text-sm text-slate-300">Set up your workspace in under a minute.</p>

          <form onSubmit={handleRegister} className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Username</label>
              <input
                type="text"
                placeholder="your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-modern"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Full Name</label>
              <input
                type="text"
                placeholder="your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-modern"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Email</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-modern"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Password</label>
              <input
                type="password"
                placeholder="at least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-modern"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Confirm Password</label>
              <input
                type="password"
                placeholder="re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-modern"
              />
            </div>

            <div className="sm:col-span-2 space-y-3">
              {error && (
                <p className="rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                  {error}
                </p>
              )}
              {success && (
                <p className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                  {success}
                </p>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Registering..." : "Create Account"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="btn-outline w-full"
              >
                Back to Login
              </button>
            </div>
          </form>
        </section>

        <section className="stagger-enter hidden rounded-3xl border border-slate-400/25 bg-slate-950/35 p-8 shadow-2xl backdrop-blur lg:block" style={{ animationDelay: "180ms" }}>
          <p className="mb-5 inline-flex rounded-full border border-orange-300/40 bg-orange-300/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-orange-100">
            New Member Flow
          </p>
          <h1 className="max-w-md text-4xl font-bold leading-tight text-white">
            Build your account and start tracking transaction slips today.
          </h1>
          <p className="mt-4 max-w-lg text-slate-300">
            The system automatically syncs user role controls, dashboard visibility, and upload access right after registration.
          </p>

          <div className="mt-10 space-y-4 text-sm text-slate-200">
            <div className="surface-card rounded-2xl p-4">1. Register with your username and email.</div>
            <div className="surface-card rounded-2xl p-4">2. Sign in and access dashboard analytics instantly.</div>
            <div className="surface-card rounded-2xl p-4">3. Upload slips and validate OCR in a guided flow.</div>
          </div>
        </section>
      </div>
    </div>
  );
}

