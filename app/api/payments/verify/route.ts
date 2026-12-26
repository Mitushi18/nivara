
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import Razorpay from "razorpay";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    // 1. Authenticate the Nivara user.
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

    // 2. Read Checkout response.
    const body = await request.json();

    const subscriptionId = body.razorpay_subscription_id;
    const paymentId = body.razorpay_payment_id;
    const signature = body.razorpay_signature;

    if (
      typeof subscriptionId !== "string" ||
      typeof paymentId !== "string" ||
      typeof signature !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid payment details" },
        { status: 400 }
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

    // 3. Verify Razorpay Checkout signature.
    const expectedSignature = createHmac("sha256", keySecret)
      .update(`${paymentId}|${subscriptionId}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(signature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return NextResponse.json(
        { error: "Payment signature verification failed" },
        { status: 400 }
      );
    }

    // 4. Fetch the subscription directly from Razorpay.
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const subscription =
      await razorpay.subscriptions.fetch(subscriptionId);

    // 5. Confirm this subscription belongs to this Nivara user.
    if (subscription.notes?.user_id !== user.id) {
      return NextResponse.json(
        { error: "Subscription ownership verification failed" },
        { status: 403 }
      );
    }

    const plan = subscription.notes?.plan;

    if (plan !== "plus" && plan !== "pro") {
      return NextResponse.json(
        { error: "Invalid subscription plan" },
        { status: 400 }
      );
    }

    const expectedPlanId =
      plan === "plus"
        ? process.env.RAZORPAY_PLUS_PLAN_ID
        : process.env.RAZORPAY_PRO_PLAN_ID;

    if (
      !expectedPlanId ||
      subscription.plan_id !== expectedPlanId
    ) {
      return NextResponse.json(
        { error: "Subscription plan mismatch" },
        { status: 400 }
      );
    }

    if (
      subscription.status !== "authenticated" &&
      subscription.status !== "active"
    ) {
      return NextResponse.json(
        {
          error: "Subscription is not authenticated yet",
          status: subscription.status,
        },
        { status: 409 }
      );
    }

    // 6. Save the verified subscription reference.
    // Paid access is NOT activated here.
    const admin = createAdminClient();

    const subscriptionData = {
      razorpay_subscription_id: subscription.id,
      razorpay_plan_id: subscription.plan_id,
      razorpay_customer_id: subscription.customer_id ?? null,
      last_payment_id: paymentId,
    };

    const { data: existing, error: lookupError } = await admin
      .from("user_subscriptions")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (lookupError) {
      console.error("Subscription lookup failed:", lookupError);

      return NextResponse.json(
        { error: "Unable to save subscription" },
        { status: 500 }
      );
    }

    if (existing) {
      const { error: updateError } = await admin
        .from("user_subscriptions")
        .update(subscriptionData)
        .eq("user_id", user.id);

      if (updateError) {
        console.error("Subscription update failed:", updateError);

        return NextResponse.json(
          { error: "Unable to save subscription" },
          { status: 500 }
        );
      }
    } else {
      const { error: insertError } = await admin
        .from("user_subscriptions")
        .insert({
          user_id: user.id,
          plan: "free",
          status: "active",
          ...subscriptionData,
        });

      if (insertError) {
        console.error("Subscription insert failed:", insertError);

        return NextResponse.json(
          { error: "Unable to save subscription" },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      verified: true,
      status: "pending_activation",
      message: "Payment verified. Waiting for Razorpay activation.",
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      { error: "Payment verification failed" },
      { status: 500 }
    );
  }
}
