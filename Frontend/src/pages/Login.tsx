import { useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loginUser } from "../services/authService";

type LoginPrefillState = {
  prefill?: {
    username?: string;
    password?: string;
  };
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = (location.state as LoginPrefillState | null)?.prefill;

  const [username, setUsername] = useState(prefill?.username ?? "");
  const [password, setPassword] = useState(prefill?.password ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showResetButton, setShowResetButton] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setShowResetButton(false);

    if (!username || !password) {
      setError("Please enter username and password.");
      return;
    }

    try {
      setLoading(true);
      const normalizedUsername = username.trim();
      const normalizedPassword = password.trim();

      const res = await loginUser({
        username: normalizedUsername,
        password: normalizedPassword,
      });

      if (!res.token) {
        setError("Login failed.");
        setShowResetButton(true);
        return;
      }

      login(res.token, {
        username: normalizedUsername,
        role: res.user?.role ?? "user",
      });

      navigate("/dashboard");
    } catch (err: unknown) {
      if (axios.isAxiosError<{ message?: string; error?: string }>(err)) {
        if (!err.response) {
          setError("Cannot connect to server. Please check backend/API.");
          setShowResetButton(false);
          return;
        }

        const apiMessage =
          err.response?.data?.message || err.response?.data?.error || "";
        const isInvalidCredentialCode =
          apiMessage === "INVALID_CREDENTIALS" ||
          apiMessage === "Username or Password invalid";

        setError(
          isInvalidCredentialCode
            ? "Username or password is invalid."
            : apiMessage || "Username or password is invalid."
        );
        setShowResetButton(true);
      } else {
        setError("Username or password is invalid.");
        setShowResetButton(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell relative min-h-screen px-4 pb-8 pt-24 sm:px-6 sm:py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section
          className="stagger-enter hidden rounded-3xl border border-slate-400/25 bg-slate-950/35 p-8 shadow-2xl backdrop-blur lg:block"
          style={{ animationDelay: "80ms" }}
        >
          <p className="mb-5 inline-flex rounded-full border border-cyan-300/40 bg-cyan-300/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-100">
            Secure Workspace
          </p>
          <h1 className="max-w-md text-4xl font-bold leading-tight text-white">
            Manage finance slips with cleaner flow and faster insights.
          </h1>
          <p className="mt-4 max-w-lg text-slate-300">
            Review uploads, validate OCR details, and track approval status in one place with a streamlined dashboard.
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="surface-card rounded-2xl p-4">
              <p className="text-sm font-semibold text-cyan-100">OCR Validation</p>
              <p className="mt-2 text-sm text-slate-300">Check extracted fields before saving to reduce manual corrections.</p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="text-sm font-semibold text-cyan-100">Role Control</p>
              <p className="mt-2 text-sm text-slate-300">Admin and user views stay separated with guarded routes.</p>
            </div>
          </div>
        </section>

        <section
          className="surface-strong stagger-enter rounded-3xl p-7 sm:p-8"
          style={{ animationDelay: "160ms" }}
        >
          <h2 className="text-3xl font-bold text-white">Welcome Back</h2>
          <p className="mt-1 text-sm text-slate-300">Sign in to Finance Slip account.</p>

          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <div className="stagger-enter" style={{ animationDelay: "220ms" }}>
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-modern"
                placeholder="your username"
              />
            </div>

            <div className="stagger-enter" style={{ animationDelay: "280ms" }}>
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-modern"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {error}
              </p>
            )}

            {showResetButton && (
              <button
                type="button"
                onClick={() => navigate("/reset-password")}
                className="text-sm font-semibold text-cyan-200 underline underline-offset-4 hover:text-cyan-100"
              >
                Forgot password?
              </button>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Signing in..." : "Sign In"}
            </button>

            <button
              type="button"
              onClick={() => navigate("/register")}
              className="btn-outline w-full"
            >
              Create Account
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
