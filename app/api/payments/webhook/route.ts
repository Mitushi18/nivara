
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type RazorpaySubscription = {
  id: string;
  plan_id: string;
  status: string;
  customer_id?: string | null;
  notes?: Record<string, string>;
  current_start?: number | null;
  current_end?: number | null;
};

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    console.error("Razorpay webhook secret is missing.");
    return NextResponse.json(
      { error: "Webhook configuration incomplete" },
      { status: 500 }
    );
  }

  try {
    // Read the original raw body before parsing JSON.
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    const eventId = request.headers.get("x-razorpay-event-id");

    if (!signature || !eventId) {
      return NextResponse.json(
        { error: "Missing webhook headers" },
        { status: 400 }
      );
    }

    const expectedSignature = createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(signature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const event = JSON.parse(rawBody);
    const eventName = event.event as string;

    const subscription = event.payload?.subscription?.entity as
      | RazorpaySubscription
      | undefined;

    if (!subscription?.id) {
      return NextResponse.json(
        { error: "Subscription information missing" },
        { status: 400 }
      );
    }

    const supportedEvents = [
      "subscription.authenticated",
      "subscription.activated",
      "subscription.charged",
      "subscription.cancelled",
      "subscription.completed",
      "subscription.pending",
      "subscription.halted",
      "subscription.paused",
      "subscription.resumed",
    ];

    if (!supportedEvents.includes(eventName)) {
      return NextResponse.json({ received: true });
    }

    const admin = createAdminClient();

    // Register the event to prevent duplicate processing.
    const { error: eventInsertError } = await admin
      .from("razorpay_webhook_events")
      .insert({
        event_id: eventId,
        event_name: eventName,
      });

    if (eventInsertError) {
      if (eventInsertError.code === "23505") {
        return NextResponse.json({
          received: true,
          duplicate: true,
        });
      }

      throw eventInsertError;
    }

    try {
      // Find the subscription already associated with this user.
      const { data: existing, error: lookupError } = await admin
        .from("user_subscriptions")
        .select("user_id")
        .eq("razorpay_subscription_id", subscription.id)
        .maybeSingle();

      if (lookupError) throw lookupError;

      const userId = subscription.notes?.user_id;

      if (!existing || !userId || existing.user_id !== userId) {
        throw new Error("Subscription ownership verification failed.");
      }

      const plan =
        subscription.plan_id === process.env.RAZORPAY_PLUS_PLAN_ID
          ? "plus"
          : subscription.plan_id === process.env.RAZORPAY_PRO_PLAN_ID
            ? "pro"
            : null;

      if (!plan) {
        throw new Error("Unknown Razorpay plan.");
      }

      const payment =
        event.payload?.payment?.entity;

      const updateData: Record<string, unknown> = {
        razorpay_customer_id: subscription.customer_id ?? null,
      };

      if (subscription.current_start) {
        updateData.current_period_start = new Date(
          subscription.current_start * 1000
        ).toISOString();
      }

      if (subscription.current_end) {
        updateData.current_period_end = new Date(
          subscription.current_end * 1000
        ).toISOString();
      }

      if (payment?.id) {
        updateData.last_payment_id = payment.id;
      }

      switch (eventName) {
        case "subscription.activated":
        case "subscription.charged":
        case "subscription.resumed":
          if (subscription.status !== "active" &&
              subscription.status !== "resumed") {
            throw new Error("Subscription is not active.");
          }

          updateData.plan = plan;
          updateData.status = "active";
          updateData.cancel_at_period_end = false;
          break;

        case "subscription.cancelled":
          updateData.plan = "free";
          updateData.status = "cancelled";
          updateData.cancel_at_period_end = false;
          break;

        case "subscription.completed":
          updateData.plan = "free";
          updateData.status = "expired";
          updateData.cancel_at_period_end = false;
          break;

        case "subscription.halted":
        case "subscription.paused":
          updateData.plan = "free";
          updateData.status = "expired";
          break;

        // Authentication alone does not grant paid access.
        case "subscription.authenticated":
        case "subscription.pending":
          break;
      }

      const { error: updateError } = await admin
        .from("user_subscriptions")
        .update(updateData)
        .eq("user_id", userId)
        .eq("razorpay_subscription_id", subscription.id);

      if (updateError) throw updateError;

      const { error: processedError } = await admin
        .from("razorpay_webhook_events")
        .update({ processed_at: new Date().toISOString() })
        .eq("event_id", eventId);

      if (processedError) throw processedError;

      return NextResponse.json({ received: true });
    } catch (processingError) {
      // Allow Razorpay to retry if processing fails.
      await admin
        .from("razorpay_webhook_events")
        .delete()
        .eq("event_id", eventId);

      throw processingError;
    }
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error);

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
