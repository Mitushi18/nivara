
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in to start your trial." },
        { status: 401 }
      );
    }

    const { data, error } = await supabase.rpc("start_pro_trial");

    if (error) {
      if (error.message.includes("PRO_TRIAL_ALREADY_USED")) {
        return NextResponse.json(
          { error: "Your free Pro trial has already been used." },
          { status: 409 }
        );
      }

      console.error("Trial activation failed:", error);

      return NextResponse.json(
        { error: "Unable to activate your Pro trial." },
        { status: 500 }
      );
    }

    const trial = Array.isArray(data) ? data[0] : data;

    if (!trial) {
      return NextResponse.json(
        { error: "Trial could not be activated." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: "Your 7-day Pro trial has started!",
      subscription: trial,
    });
  } catch (error) {
    console.error("Trial API error:", error);

    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
