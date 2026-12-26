"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Subscription = {
  plan: "free" | "plus" | "pro";
  status: string;
  trial_end: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadSettings = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    setEmail(user.email || "");

    const response = await fetch("/api/subscription");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load subscription.");
    }

    setSubscription(data.subscription);
    setLoading(false);
  };

  useEffect(() => {
    loadSettings().catch((err) => {
      setError(err.message || "Unable to load settings.");
      setLoading(false);
    });
  }, []);

  const handleCancel = async () => {
    if (
      !window.confirm(
        "Are you sure you want to cancel? Your paid access will continue until the current billing period ends."
      )
    ) {
      return;
    }

    setCancelLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/payments/cancel", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to cancel subscription.");
      }

      setMessage(data.message || "Cancellation scheduled successfully.");
      await loadSettings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to cancel subscription."
      );
    } finally {
      setCancelLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const formatDate = (date: string | null) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8f5] px-6 py-10">
        <div className="mx-auto max-w-4xl">
          <p className="text-gray-600">Loading settings...</p>
        </div>
      </main>
    );
  }

  const planName =
    subscription?.plan === "pro"
      ? "Nivara Pro"
      : subscription?.plan === "plus"
        ? "Nivara Plus"
        : "Nivara Free";

  const isPaid = subscription?.plan === "plus" || subscription?.plan === "pro";

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-[#5d8a68] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-6">
          <h1 className="text-3xl font-bold text-[#26352b]">Settings</h1>
          <p className="mt-2 text-gray-600">
            Manage your Nivara account and preferences.
          </p>
        </div>

        {/* ACCOUNT */}

        <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#26352b]">Account</h2>
          <p className="mt-1 text-sm text-gray-500">
            Your Nivara account information.
          </p>

          <div className="mt-6 rounded-xl bg-[#f7f8f5] p-5">
            <p className="text-sm text-gray-500">Email address</p>
            <p className="mt-2 font-medium text-[#26352b]">{email}</p>
          </div>
        </section>

        {/* SUBSCRIPTION */}

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#26352b]">
            Subscription & Billing
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Manage your Nivara membership and billing.
          </p>

          <div className="mt-6 rounded-xl bg-[#f7f8f5] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-500">Current plan</p>
                <p className="mt-1 text-2xl font-bold text-[#26352b]">
                  {planName}
                </p>
              </div>

              <span className="rounded-full bg-[#eef5ef] px-3 py-1 text-xs font-semibold capitalize text-[#315c3b]">
                {subscription?.status || "Unknown"}
              </span>
            </div>

            {subscription?.status === "trialing" && (
              <p className="mt-4 text-sm text-gray-600">
                Your Pro trial ends on {formatDate(subscription.trial_end)}.
              </p>
            )}

            {isPaid && (
              <div className="mt-5 border-t border-gray-200 pt-5">
                <p className="text-sm text-gray-500">
                  {subscription?.cancel_at_period_end
                    ? "Access ends on"
                    : "Next billing date"}
                </p>

                <p className="mt-1 font-semibold text-[#26352b]">
                  {formatDate(subscription?.current_period_end || null)}
                </p>

                {subscription?.cancel_at_period_end && (
                  <p className="mt-3 text-sm text-amber-700">
                    Cancellation is scheduled. Your paid features remain
                    available until the current billing period ends.
                  </p>
                )}

                {subscription?.status === "active" &&
                  !subscription?.cancel_at_period_end && (
                    <button
                      onClick={handleCancel}
                      disabled={cancelLoading}
                      className="mt-6 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      {cancelLoading
                        ? "Processing..."
                        : "Cancel subscription"}
                    </button>
                  )}
              </div>
            )}

            {!isPaid && (
              <div className="mt-5">
                <p className="text-sm text-gray-600">
                  Explore additional features with Nivara Plus and Pro.
                </p>

                <Link
                  href="/pricing"
                  className="mt-4 inline-block rounded-xl bg-[#315c3b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#25482e]"
                >
                  Explore Plans
                </Link>
              </div>
            )}
          </div>

          {message && (
            <p className="mt-4 text-sm text-green-700">{message}</p>
          )}

          {error && (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          )}
        </section>

        {/* SECURITY */}

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#26352b]">Security</h2>
          <p className="mt-1 text-sm text-gray-500">
            Keep your Nivara account secure.
          </p>

          <div className="mt-6 rounded-xl border border-gray-200 p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold text-[#26352b]">
                  Account authentication
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Your account is protected by Supabase authentication.
                </p>
              </div>

              <span className="w-fit rounded-full bg-[#eef5ef] px-3 py-1 text-xs font-semibold text-[#315c3b]">
                Protected
              </span>
            </div>
          </div>
        </section>

        {/* PRIVACY */}

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#26352b]">Privacy</h2>
          <p className="mt-1 text-sm text-gray-500">
            Important information about your financial data.
          </p>

          <div className="mt-6 rounded-xl bg-[#f7f8f5] p-5">
            <p className="font-semibold text-[#26352b]">
              Your financial information
            </p>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              Nivara currently stores the financial information that you
              choose to enter, such as assets, bank balances and liabilities.
              Your data is associated with your account so that other users
              cannot access it through Nivara.
            </p>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              Never enter bank passwords, UPI PINs, OTPs, debit-card PINs or
              other banking credentials into Nivara.
            </p>
          </div>
        </section>

        {/* LOGOUT */}

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#26352b]">Account Actions</h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage your current session.
          </p>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-6 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </section>

        <p className="mt-8 pb-4 text-center text-xs text-gray-400">
          Nivara · Personal Wealth Operating System
        </p>
      </div>
    </main>
  );
}