import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createBooking, purchaseMonthlyPass } from "@/lib/store";
import { isRazorpayConfigured } from "@/lib/supabase";
import { BookingKind, CorridorId } from "@/lib/types";

function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const purpose = String(body.purpose || "BOOKING");

    const razorpayOrderId = String(body.razorpay_order_id || "");
    const razorpayPaymentId = String(body.razorpay_payment_id || "");
    const razorpaySignature = String(body.razorpay_signature || "");

    if (isRazorpayConfigured()) {
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return NextResponse.json(
          { error: "Missing Razorpay payment signature fields." },
          { status: 400 }
        );
      }
      const valid = verifyRazorpaySignature(
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        process.env.RAZORPAY_KEY_SECRET!
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid Razorpay payment signature." },
          { status: 400 }
        );
      }
    }

    if (purpose === "PASS") {
      const result = await purchaseMonthlyPass({
        holderName: String(body.holderName || ""),
        holderEmail: String(body.holderEmail || ""),
        corridorId: (body.corridorId || "kharadi-ramwadi") as CorridorId,
        razorpayPaymentId: razorpayPaymentId || undefined,
      });
      return NextResponse.json(result, { status: 201 });
    }

    const result = await createBooking({
      kind: (body.kind || "FEEDER_SINGLE") as BookingKind,
      tripId: String(body.tripId || ""),
      passengerName: String(body.passengerName || ""),
      passengerEmail: String(body.passengerEmail || ""),
      pickupStop: String(body.pickupStop || ""),
      dropStop: String(body.dropStop || ""),
      useMonthlyPass: Boolean(body.useMonthlyPass),
      razorpayOrderId: razorpayOrderId || undefined,
      razorpayPaymentId: razorpayPaymentId || undefined,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Payment verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
