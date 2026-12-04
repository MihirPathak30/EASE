import { NextRequest, NextResponse } from "next/server";
import { createBooking } from "@/lib/store";
import { BookingKind } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const kind = body.kind as BookingKind;
    const tripId = String(body.tripId || "");
    const passengerName = String(body.passengerName || "");
    const passengerEmail = String(body.passengerEmail || "");
    const pickupStop = String(body.pickupStop || "");
    const dropStop = String(body.dropStop || "");
    const useMonthlyPass = Boolean(body.useMonthlyPass);

    if (!tripId || !passengerName || !passengerEmail) {
      return NextResponse.json(
        { error: "Name, work email, and trip selection are required." },
        { status: 400 }
      );
    }

    const result = await createBooking({
      kind,
      tripId,
      passengerName,
      passengerEmail,
      pickupStop,
      dropStop,
      useMonthlyPass,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create booking.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
