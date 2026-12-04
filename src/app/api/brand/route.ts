import { NextRequest, NextResponse } from "next/server";
import { updateBrandSettings } from "@/lib/store";

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const state = await updateBrandSettings({
      name: typeof body.name === "string" ? body.name : undefined,
      shortCode:
        typeof body.shortCode === "string" ? body.shortCode : undefined,
      tagline: typeof body.tagline === "string" ? body.tagline : undefined,
    });
    return NextResponse.json({ state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update brand settings.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
