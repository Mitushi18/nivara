"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  hasFeatureAccess,
  type FeatureAccess,
  type Subscription,
} from "@/lib/subscription/access";

type Props = {
  requiredPlan: FeatureAccess;
  children: ReactNode;
};

export default function SubscriptionGate({
  requiredPlan,
  children,
}: Props) {
  const router = useRouter();

  const [subscription, setSubscription] =
    useState<Subscription | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function checkSubscription() {
      try {
        const response = await fetch("/api/subscription", {
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to verify your subscription.");
        }

        const result = await response.json();

        if (!cancelled) {
          setSubscription(result.subscription);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to verify your subscription. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    checkSubscription();

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-gray-500">
          Checking your subscription...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-semibold text-red-700">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-xl bg-[#315c3b] px-5 py-2 text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!hasFeatureAccess(subscription, requiredPlan)) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-5">
        <div className="max-w-lg rounded-3xl border border-[#dce8dc] bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#24452d]">
            Upgrade Your Nivara Plan
          </h1>

          <p className="mt-3 text-gray-600">
            This feature requires the {requiredPlan.toUpperCase()} plan.
            Upgrade your subscription to unlock it.
          </p>

          <a
            href="/pricing"
            className="mt-6 inline-block rounded-xl bg-[#315c3b] px-6 py-3 font-semibold text-white hover:bg-[#24452d]"
          >
            View Plans
          </a>

          <a
            href="/dashboard"
            className="mt-4 block text-sm text-gray-500 hover:underline"
          >
            Back to Dashboard
          </a>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}