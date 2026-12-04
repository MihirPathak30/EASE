import { AppShell } from "@/components/AppShell";
import { getDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialState = await getDb();
  return <AppShell initialState={initialState} />;
}
