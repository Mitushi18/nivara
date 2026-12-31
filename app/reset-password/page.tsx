
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [supabase] = useState(() => createClient());
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const prepareSession = async () => {
      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get("token_hash");
      const type = params.get("type");
      const code = params.get("code");

      if (tokenHash && type === "recovery") {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        });

        if (error) {
          if (active) {
            setError("This password reset link is invalid or expired. Please request a new one.");
          }
          return;
        }
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          if (active) {
            setError("This password reset link is invalid or expired. Please request a new one.");
          }
          return;
        }
      }

      const { data, error: sessionError } = await supabase.auth.getSession();

      if (!active) return;

      if (data.session && !sessionError) {
        setReady(true);
      } else {
        setError("Your reset session could not be verified. Please request a new password reset link.");
      }
    };

    prepareSession();

    return () => {
      active = false;
    };
  }, [supabase]);

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Your password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match. Please try again.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({ password });

    setLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setMessage("Your password has been updated successfully. You can now sign in with your new password.");
      setPassword("");
      setConfirmPassword("");
      setReady(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f7f8f5] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg border border-[#e7ebe5]">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl font-bold tracking-[0.18em] text-[#24372f]">
            NIVARA
          </Link>
          <p className="mt-3 text-sm text-gray-500">
            Your money, organised. Your future, clearer.
          </p>
        </div>

        <h1 className="text-2xl font-semibold text-[#24372f] text-center">
          Create a New Password
        </h1>

        <p className="mt-2 mb-7 text-sm text-gray-500 text-center">
          Set a new password to securely access your Nivara account.
        </p>

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {ready && (
          <form onSubmit={handleReset} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#24372f]">
                New Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your new password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#527563]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#24372f]">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#527563]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#24372f] py-3 font-medium text-white transition hover:bg-[#344d40] disabled:opacity-60"
            >
              {loading ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        )}

        {message && (
          <Link
            href="/login"
            className="block text-center text-sm font-medium text-[#527563] hover:underline"
          >
            Sign in to Nivara
          </Link>
        )}

        {!ready && !message && (
          <Link
            href="/login"
            className="block text-center text-sm font-medium text-[#527563] hover:underline"
          >
            Return to Login
          </Link>
        )}

        {!message && (
          <p className="mt-7 text-center text-sm text-gray-500">
            Remember your password?{" "}
            <Link href="/login" className="font-medium text-[#527563] hover:underline">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
