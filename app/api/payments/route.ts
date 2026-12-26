
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const plan = body.plan;

    if (plan !== "plus" && plan !== "pro") {
      return NextResponse.json(
        { error: "Invalid subscription plan" },
        { status: 400 }
      );
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    const planId =
      plan === "plus"
        ? process.env.RAZORPAY_PLUS_PLAN_ID
        : process.env.RAZORPAY_PRO_PLAN_ID;

    if (!keyId || !keySecret || !planId) {
      return NextResponse.json(
        { error: "Payment configuration is incomplete" },
        { status: 500 }
      );
    }

    const admin = createAdminClient();

    // Check the user's existing subscription.
    const { data: existing, error: lookupError } = await admin
      .from("user_subscriptions")
      .select("plan, status, razorpay_subscription_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (
      existing?.razorpay_subscription_id ||
      (existing?.plan !== "free" &&
        existing?.status === "active")
    ) {
      return NextResponse.json(
        {
          error: "An existing subscription must be resolved before purchasing another plan.",
        },
        { status: 409 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const subscription = await razorpay.subscriptions.create({
      plan_id: planId,
      total_count: 1200,
      quantity: 1,
      customer_notify: 1,
      notes: {
        user_id: user.id,
        plan,
        product: "Nivara",
      },
    });

    // Save the subscription ID before returning it to Checkout.
    const subscriptionData = {
      razorpay_subscription_id: subscription.id,
      razorpay_plan_id: planId,
      razorpay_customer_id: subscription.customer_id ?? null,
    };

    const { error: saveError } = existing
      ? await admin
          .from("user_subscriptions")
          .update(subscriptionData)
          .eq("user_id", user.id)
      : await admin
          .from("user_subscriptions")
          .insert({
            user_id: user.id,
            plan: "free",
            status: "active",
            ...subscriptionData,
          });

    if (saveError) {
      console.error("Subscription database save failed:", saveError);

      return NextResponse.json(
        { error: "Unable to save subscription details" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      subscriptionId: subscription.id,
      keyId,
      plan,
    });
  } catch (error) {
    console.error("Razorpay subscription creation failed:", error);

    return NextResponse.json(
      { error: "Unable to create subscription" },
      { status: 500 }
    );
  }
}
