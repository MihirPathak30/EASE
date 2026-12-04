import { NextRequest, NextResponse } from "next/server";
import { checkInBooking } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || "");
    if (!code) {
      return NextResponse.json(
        { error: "Booking code is required." },
        { status: 400 }
      );
    }
    const result = await checkInBooking(code);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to check in passenger.";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
