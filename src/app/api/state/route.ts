import { NextResponse } from "next/server";
import { getDb, resetDb } from "@/lib/store";

export async function GET() {
  const state = await getDb();
  return NextResponse.json(state);
}

export async function DELETE() {
  const state = await resetDb();
  return NextResponse.json(state);
}
