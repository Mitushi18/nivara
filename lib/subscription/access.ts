export type SubscriptionPlan = "free" | "plus" | "pro";

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "expired"
  | "cancelled";

export type Subscription = {
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  trial_start: string | null;
  trial_end: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
};

export type FeatureAccess = "free" | "plus" | "pro";

const PLAN_LEVEL: Record<SubscriptionPlan, number> = {
  free: 0,
  plus: 1,
  pro: 2,
};

export function hasFeatureAccess(
  subscription: Subscription | null,
  requiredPlan: FeatureAccess
): boolean {
  if (requiredPlan === "free") return true;

  if (!subscription) return false;

  const validTrial =
    subscription.status === "trialing" &&
    subscription.trial_end !== null &&
    new Date(subscription.trial_end).getTime() > Date.now();

  if (validTrial) {
    return true;
  }

  if (subscription.status !== "active") {
    return false;
  }

  return (
    PLAN_LEVEL[subscription.plan] >=
    PLAN_LEVEL[requiredPlan]
  );
}