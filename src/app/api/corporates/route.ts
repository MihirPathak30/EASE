import { NextRequest, NextResponse } from "next/server";
import { onboardCorporate } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const companyName = String(body.companyName || "");
    const domain = String(body.domain || "");
    const itPark = String(body.itPark || "");
    const monthlySeatsPlan = Number(body.monthlySeatsPlan || 50);

    if (!companyName || !domain || !itPark) {
      return NextResponse.json(
        { error: "Company name, email domain, and IT park are required." },
        { status: 400 }
      );
    }

    const result = await onboardCorporate({
      companyName,
      domain,
      itPark,
      monthlySeatsPlan,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to onboard corporate.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
