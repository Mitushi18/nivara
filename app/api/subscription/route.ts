import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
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

    // Automatically expire an overdue Pro trial.
    const { error: expiryError } = await supabase.rpc(
      "expire_my_pro_trial"
    );

    if (expiryError) {
      console.error("Trial expiry check failed:", expiryError);

      return NextResponse.json(
        { error: "Unable to check subscription expiry" },
        { status: 500 }
      );
    }

    const { data: subscription, error } = await supabase
      .from("user_subscriptions")
      .select(
        "plan, status, trial_start, trial_end, current_period_start, current_period_end"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Subscription lookup failed:", error);

      return NextResponse.json(
        { error: "Unable to retrieve subscription" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      subscription: subscription ?? {
        plan: "free",
        status: "active",
        trial_start: null,
        trial_end: null,
        current_period_start: null,
        current_period_end: null,
      },
    });
  } catch (error) {
    console.error("Subscription API error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}