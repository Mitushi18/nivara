
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST() {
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

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Payment configuration incomplete" },
        { status: 500 }
      );
    }

    const admin = createAdminClient();

    const { data: subscription, error: lookupError } = await admin
      .from("user_subscriptions")
      .select(
        "plan, status, razorpay_subscription_id, cancel_at_period_end"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (
      !subscription?.razorpay_subscription_id ||
      !["plus", "pro"].includes(subscription.plan) ||
      subscription.status !== "active"
    ) {
      return NextResponse.json(
        { error: "No active paid subscription found." },
        { status: 400 }
      );
    }

    if (subscription.cancel_at_period_end) {
      return NextResponse.json({
        success: true,
        message: "Cancellation is already scheduled.",
      });
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

   await razorpay.subscriptions.cancel(
  subscription.razorpay_subscription_id,
  true
);

    const { error: updateError } = await admin
      .from("user_subscriptions")
      .update({ cancel_at_period_end: true })
      .eq("user_id", user.id)
      .eq(
        "razorpay_subscription_id",
        subscription.razorpay_subscription_id
      );

    if (updateError) {
      console.error("Cancellation status update failed:", updateError);

      return NextResponse.json(
        { error: "Cancellation requested but local status update failed. Please contact support." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your subscription will end after the current billing period.",
    });
  } catch (error) {
    console.error("Subscription cancellation failed:", error);

    return NextResponse.json(
      { error: "Unable to cancel subscription." },
      { status: 500 }
    );
  }
}
