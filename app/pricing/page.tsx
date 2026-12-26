
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PRICING } from "@/lib/config/pricing";
import { createClient } from "@/lib/supabase/client";

type PaidPlan = "plus" | "pro";

type CheckoutResponse = {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
};

type CheckoutOptions = {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  handler: (response: CheckoutResponse) => void;
  prefill?: { email?: string };
  theme?: { color: string };
  modal?: { ondismiss: () => void };
};

type CheckoutInstance = {
  open: () => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: CheckoutOptions) => CheckoutInstance;
  }
}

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
  const [loadingPlan, setLoadingPlan] = useState<PaidPlan | null>(null);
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
        headers: { "Content-Type": "application/json" },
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
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePurchase(plan: PaidPlan) {
    setLoading(true);
    setLoadingPlan(plan);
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

      // Load Razorpay Checkout.
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("Unable to load payment checkout."));
          document.body.appendChild(script);
        });
      }

      if (!window.Razorpay) {
        throw new Error("Payment checkout is unavailable.");
      }

      // Create subscription securely on our server.
      const createResponse = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });

      const subscriptionData = await createResponse.json();

      if (!createResponse.ok) {
        throw new Error(
          subscriptionData.error || "Unable to create subscription."
        );
      }

      const checkout = new window.Razorpay({
        key: subscriptionData.keyId,
        subscription_id: subscriptionData.subscriptionId,
        name: "Nivara",
        description:
          plan === "plus" ? "Nivara Plus Monthly" : "Nivara Pro Monthly",
        prefill: {
          email: user.email || "",
        },
        theme: {
          color: "#315c3b",
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setLoadingPlan(null);
          },
        },
        handler: async (checkoutResponse) => {
          try {
            const verifyResponse = await fetch(
              "/api/payments/verify",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(checkoutResponse),
              }
            );

            const verification = await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(
                verification.error || "Payment verification failed."
              );
            }

            setMessage(
              "Payment details verified. Your subscription activation is being confirmed."
            );

            router.refresh();
          } catch (error) {
            setErrorMessage(
              error instanceof Error
                ? error.message
                : "Unable to verify payment."
            );
          } finally {
            setLoading(false);
            setLoadingPlan(null);
          }
        },
      });

      checkout.open();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to start checkout."
      );
      setLoading(false);
      setLoadingPlan(null);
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

                {plan.key === "free" ? (
                  <Link
                    href="/signup"
                    className="mt-8 block rounded-xl bg-[#315c3b] px-5 py-3 text-center font-semibold text-white transition hover:bg-[#24452d]"
                  >
                    Get Started Free
                  </Link>
                ) : (
                  <>
                    {plan.key === "pro" && (
                      <button
                        type="button"
                        onClick={handleStartTrial}
                        disabled={loading}
                        className="mt-8 block w-full rounded-xl border border-[#315c3b] px-5 py-3 text-center font-semibold text-[#315c3b] transition hover:bg-[#e4eee4] disabled:opacity-60"
                      >
                        {loading ? "Please wait..." : "Start 7-Day Pro Trial"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        handlePurchase(plan.key as PaidPlan)
                      }
                      disabled={loading}
                      className={`${plan.key === "pro" ? "mt-3" : "mt-8"} block w-full rounded-xl bg-[#315c3b] px-5 py-3 text-center font-semibold text-white transition hover:bg-[#24452d] disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      {loadingPlan === plan.key
                        ? "Connecting to Razorpay..."
                        : `Subscribe to ${details.name}`}
                    </button>
                  </>
                )}
              </section>
            );
          })}
        </div>

        <p className="mt-10 text-center text-xs text-gray-500">
          Paid subscriptions renew monthly until cancelled.
          The Pro trial is free for 7 days and does not require
          payment details.
        </p>
      </div>
    </main>
  );
}
