
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data, error: dbError } = await admin
      .from("user_subscriptions")
      .select("razorpay_subscription_id, cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle();

    if (dbError || !data?.razorpay_subscription_id) {
      return NextResponse.json(
        { error: "Subscription not found" },
        { status: 404 }
      );
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });

    const result: any = await razorpay.subscriptions.fetch(
      data.razorpay_subscription_id
    );

    return NextResponse.json({
      status: result.status,
      has_scheduled_changes: result.has_scheduled_changes,
      schedule_change_at: result.schedule_change_at,
      current_end: result.current_end,
      end_at: result.end_at,
      cancel_at_period_end: data.cancel_at_period_end,
    });
  } catch (error) {
    console.error("Subscription status check failed:", error);
    return NextResponse.json(
      { error: "Unable to fetch subscription status" },
      { status: 500 }
    );
  }
}