
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PRICING } from "@/lib/config/pricing";
import { createClient } from "@/lib/supabase/client";

const plans = [
  {
    key: "free",
    description: "Get started with smarter money management.",
    features: [
      "Personal financial dashboard",
      "Assets and bank account tracking",
      "Liabilities and EMI tracking",
      "Income and expense tracking",
      "Monthly budgets",
      "Financial goals",
      "Basic financial reports",
    ],
  },
  {
    key: "plus",
    description: "Understand your finances in greater detail.",
    features: [
      "Everything in Free",
      "Advanced Financial Insights",
      "Advanced Portfolio Analytics",
      "Detailed financial reports",
      "Extended financial trends",
      "Advanced EMI forecasts",
      "Enhanced goal tracking",
    ],
  },
  {
    key: "pro",
    description: "Take your financial planning further.",
    features: [
      "Everything in Plus",
      "Retirement and FIRE planning",
      "Personalised financial recommendations",
      "Advanced financial simulations",
      "Investment allocation analysis",
      "Advanced planning tools",
    ],
  },
] as const;

export default function PricingPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleStartTrial() {
    setLoading(true);
    setMessage("");
    setErrorMessage("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.push("/login");
        return;
      }

      const response = await fetch("/api/subscription/trial", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(
          result.error || "Unable to start your Pro trial."
        );
        return;
      }

      setMessage("Your 7-day Pro trial has started successfully!");

      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f8f5] px-5 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-[#527b5b]"
          >
            ← Back to Dashboard
          </Link>

          <h1 className="mt-6 text-4xl font-bold text-[#24452d]">
            Simple, Transparent Pricing
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-gray-600">
            Choose the Nivara plan that fits your financial journey.
            Start free and upgrade whenever you are ready.
          </p>

          <p className="mt-3 text-sm font-semibold text-[#527b5b]">
            Try Pro free for 7 days. No payment details required.
          </p>
        </div>

        {errorMessage && (
          <div className="mx-auto mt-6 max-w-xl rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {message && (
          <div className="mx-auto mt-6 max-w-xl rounded-xl border border-green-200 bg-green-50 p-4 text-center text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const details = PRICING.plans[plan.key];

            return (
              <section
                key={plan.key}
                className={`flex flex-col rounded-3xl border p-7 shadow-sm ${
                  plan.key === "pro"
                    ? "border-[#527b5b] bg-[#edf5ed]"
                    : "border-[#dce8dc] bg-white"
                }`}
              >
                {plan.key === "pro" && (
                  <span className="mb-4 w-fit rounded-full bg-[#315c3b] px-3 py-1 text-xs font-semibold text-white">
                    BEST VALUE
                  </span>
                )}

                <h2 className="text-2xl font-bold text-[#315c3b]">
                  {details.name}
                </h2>

                <p className="mt-2 min-h-12 text-sm text-gray-600">
                  {plan.description}
                </p>

                <div className="mt-5">
                  <span className="text-4xl font-bold text-[#24452d]">
                    ₹{details.price}
                  </span>

                  <span className="text-sm text-gray-500">
                    {" "}/ month
                  </span>
                </div>

                <div className="my-6 h-px bg-[#dce8dc]" />

                <p className="mb-4 font-semibold text-gray-800">
                  What's included
                </p>

                <ul className="flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex gap-2 text-sm text-gray-700"
                    >
                      <span className="font-bold text-[#527b5b]">
                        ✓
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {plan.key === "pro" ? (
                  <button
                    type="button"
                    onClick={handleStartTrial}
                    disabled={loading}
                    className="mt-8 block w-full rounded-xl bg-[#315c3b] px-5 py-3 text-center font-semibold text-white transition hover:bg-[#24452d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading
                      ? "Activating Trial..."
                      : "Start 7-Day Pro Trial"}
                  </button>
                ) : plan.key === "free" ? (
                  <Link
                    href="/signup"
                    className="mt-8 block rounded-xl bg-[#315c3b] px-5 py-3 text-center font-semibold text-white transition hover:bg-[#24452d]"
                  >
                    Get Started Free
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="mt-8 block w-full cursor-not-allowed rounded-xl border border-[#cbdccb] px-5 py-3 text-center font-semibold text-gray-500"
                  >
                    Coming Soon
                  </button>
                )}
              </section>
            );
          })}
        </div>

        <p className="mt-10 text-center text-xs text-gray-500">
          Plus and Pro paid subscriptions are not yet available.
          The Pro trial is free for 7 days and does not require
          payment details.
        </p>
      </div>
    </main>
  );
}
