import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { BRAND_CONFIG } from "@/config/brand";
import { getDb } from "@/lib/store";
import { isRazorpayConfigured } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const purpose = String(body.purpose || "BOOKING"); // BOOKING | PASS
    const tripId = String(body.tripId || "");
    const kind = String(body.kind || "FEEDER_SINGLE");

    let amountInr: number = BRAND_CONFIG.pricing.feederSingleRide;

    if (purpose === "PASS") {
      amountInr = BRAND_CONFIG.pricing.feederMonthlyPass;
    } else {
      const db = await getDb();
      if (kind === "CARPOOL") {
        const ride = db.carpools.find((c) => c.id === tripId);
        if (!ride) {
          return NextResponse.json(
            { error: "Carpool ride not found." },
            { status: 404 }
          );
        }
        amountInr = ride.farePerSeat + ride.platformFee;
      } else {
        const shuttle = db.shuttles.find((s) => s.id === tripId);
        if (!shuttle) {
          return NextResponse.json(
            { error: "Shuttle not found." },
            { status: 404 }
          );
        }
        amountInr = shuttle.fareSingle;
      }
    }

    if (!isRazorpayConfigured()) {
      return NextResponse.json({
        mode: "demo",
        amountInr,
        currency: "INR",
      });
    }

    const rzp = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });

    const order = await rzp.orders.create({
      amount: amountInr * 100,
      currency: "INR",
      receipt: `ease_${Date.now()}`,
      notes: { purpose, tripId, kind },
    });

    return NextResponse.json({
      mode: "razorpay",
      keyId: process.env.RAZORPAY_KEY_ID,
      order,
      amountInr,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create payment order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
