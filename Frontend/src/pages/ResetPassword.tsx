import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import { checkResetEmail, resetPassword } from "../services/authService";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = useMemo(() => (searchParams.get("token") ?? "").trim(), [searchParams]);
  const isTokenMode = token.length > 0;

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [hasSentResetEmail, setHasSentResetEmail] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (resendCountdown <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setResendCountdown((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  const sendResetEmail = async (targetEmail: string, isResend = false) => {
    try {
      setLoading(true);
      await checkResetEmail({ email: targetEmail.trim() });
      setHasSentResetEmail(true);
      setResendCountdown(60);
      setSuccess(
        isResend
          ? "A new reset link has been sent. Please check your inbox."
          : "If this email exists, a reset link has been sent."
      );
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Unable to send reset email."
        );
      } else {
        setError("Unable to send reset email.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }

    await sendResetEmail(email);
  };

  const handleResendEmail = async () => {
    if (loading || resendCountdown > 0) {
      return;
    }

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }

    await sendResetEmail(email, true);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedPassword = newPassword.trim();
    const trimmedConfirm = confirmPassword.trim();

    if (!trimmedPassword || !trimmedConfirm) {
      setError("Please fill in both password fields.");
      return;
    }

    if (trimmedPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (trimmedPassword !== trimmedConfirm) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      await resetPassword({ token, new_password: trimmedPassword });
      setSuccess("Password changed successfully. Redirecting to login...");
      window.setTimeout(() => navigate("/login"), 1300);
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Reset password failed."
        );
      } else {
        setError("Reset password failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell relative min-h-screen px-4 pb-8 pt-24 sm:px-6 sm:py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-5xl items-center gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section
          className="stagger-enter hidden rounded-3xl border border-slate-400/25 bg-slate-950/35 p-8 shadow-2xl backdrop-blur lg:block"
          style={{ animationDelay: "100ms" }}
        >
          <p className="mb-5 inline-flex rounded-full border border-cyan-300/40 bg-cyan-300/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-100">
            Recovery Flow
          </p>
          <h1 className="max-w-md text-4xl font-bold leading-tight text-white">
            {isTokenMode
              ? "Create your new password to regain access now."
              : "Recover access securely without losing your account data."}
          </h1>
          <p className="mt-4 max-w-lg text-slate-300">
            {isTokenMode
              ? "This secure link lets you set a new password directly. Confirm it and return to login."
              : "Enter your registered email and we will send a secure reset link if the account exists."}
          </p>
        </section>

        <section
          className="surface-strong stagger-enter rounded-3xl p-7 sm:p-8"
          style={{ animationDelay: "180ms" }}
        >
          <h2 className="text-3xl font-bold text-white">
            {isTokenMode ? "Set New Password" : "Reset Password"}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {isTokenMode
              ? "Enter your new password and confirm it below."
              : "We will verify your email before sending reset instructions."}
          </p>

          {!isTokenMode ? (
            <form onSubmit={handleEmailSubmit} className="mt-7 space-y-4">
              <div>
                <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (hasSentResetEmail) {
                      setHasSentResetEmail(false);
                      setResendCountdown(0);
                    }
                  }}
                  className="input-modern"
                />
              </div>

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

              {!hasSentResetEmail && (
                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? "Sending..." : "Send Reset Email"}
                </button>
              )}

              {hasSentResetEmail && (
                <div className="space-y-3">
                  {resendCountdown > 0 ? (
                    <p className="rounded-xl border border-slate-300/20 bg-slate-900/35 px-3 py-2 text-sm text-slate-200">
                      Did not receive the email? You can resend in{" "}
                      <span className="font-semibold text-cyan-200">{resendCountdown}s</span>.
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendEmail}
                      disabled={loading}
                      className="btn-outline w-full"
                    >
                      {loading ? "Sending..." : "Resend Reset Email"}
                    </button>
                  )}
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="mt-7 space-y-4">
              <div>
                <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">
                  New Password
                </label>
                <input
                  type="password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-modern"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">
                  Confirm Password
                </label>
                <input
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-modern"
                />
              </div>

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
                {loading ? "Saving..." : "Update Password"}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => navigate("/login")}
            className="btn-outline mt-4 w-full"
          >
            Back to Login
          </button>
        </section>
      </div>
    </div>
  );
}
