import { NextResponse } from "next/server";
import { isRazorpayConfigured, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  const supabaseReady = isSupabaseConfigured();
  const razorpayReady = isRazorpayConfigured();

  return NextResponse.json({
    status: "ok",
    database: supabaseReady ? "supabase-postgres" : "local-json",
    auth: supabaseReady ? "supabase-email-otp" : "domain-preview",
    payments: razorpayReady ? "razorpay-live" : "demo-upi",
  });
}
