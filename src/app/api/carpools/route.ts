import { NextRequest, NextResponse } from "next/server";
import { createCarpoolRide } from "@/lib/store";
import { CorridorId } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const corridorId = (body.corridorId || "kharadi-ramwadi") as CorridorId;
    const driverName = String(body.driverName || "");
    const driverEmail = String(body.driverEmail || "");
    const vehicle = String(body.vehicle || "");
    const origin = String(body.origin || "");
    const destinationStopId = String(body.destinationStopId || "eon-phase-1");
    const departureTime = String(body.departureTime || "09:10 AM");
    const farePerSeat = Number(body.farePerSeat || 50);
    const seatsAvailable = Number(body.seatsAvailable || 2);
    const womenOnly = Boolean(body.womenOnly);
    const routeNote = String(body.routeNote || "");

    if (!driverName || !driverEmail || !vehicle || !origin) {
      return NextResponse.json(
        { error: "Driver name, work email, vehicle, and origin are required." },
        { status: 400 }
      );
    }

    const result = await createCarpoolRide({
      corridorId,
      driverName,
      driverEmail,
      vehicle,
      origin,
      destinationStopId,
      departureTime,
      farePerSeat,
      seatsAvailable,
      womenOnly,
      routeNote,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to publish carpool ride.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
