import { NextRequest, NextResponse } from "next/server";
import { purchaseMonthlyPass } from "@/lib/store";
import { CorridorId } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const holderName = String(body.holderName || "");
    const holderEmail = String(body.holderEmail || "");
    const corridorId = (body.corridorId || "kharadi-ramwadi") as CorridorId;

    if (!holderName || !holderEmail) {
      return NextResponse.json(
        { error: "Name and work email are required to issue a pass." },
        { status: 400 }
      );
    }

    const result = await purchaseMonthlyPass({
      holderName,
      holderEmail,
      corridorId,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to purchase monthly pass.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
