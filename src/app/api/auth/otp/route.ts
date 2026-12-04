import { NextRequest, NextResponse } from "next/server";
import { verifyCorporateEmail } from "@/lib/store";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || "send");
    const email = String(body.email || "").trim().toLowerCase();
    const token = String(body.token || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid work email is required." },
        { status: 400 }
      );
    }

    const corp = verifyCorporateEmail(email);
    const sb = getSupabaseServerClient();

    if (!sb) {
      return NextResponse.json({
        mode: "demo",
        verified: corp.verified,
        companyName: corp.companyName,
        message: corp.verified
          ? `Domain @${corp.domain} verified in preview mode. Add Supabase keys in .env.local for live email OTP.`
          : "Domain is not on the partner IT list.",
      });
    }

    if (action === "send") {
      const { error } = await sb.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true },
      });
      if (error) throw new Error(error.message);
      return NextResponse.json({
        mode: "supabase-otp",
        sent: true,
        companyName: corp.companyName,
        message: `6-digit verification OTP sent to ${email}.`,
      });
    }

    if (action === "verify") {
      if (!token) {
        return NextResponse.json(
          { error: "Enter the 6-digit OTP code from your email." },
          { status: 400 }
        );
      }
      const { error } = await sb.auth.verifyOtp({
        email,
        token,
        type: "email",
      });
      if (error) throw new Error(error.message);
      return NextResponse.json({
        mode: "supabase-otp",
        verified: true,
        companyName: corp.companyName,
        message: `Email ${email} verified via Supabase Auth.`,
      });
    }

    return NextResponse.json({ error: "Invalid OTP action." }, { status: 400 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "OTP verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
