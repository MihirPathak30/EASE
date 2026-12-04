"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  MapPin,
  Moon,
  RotateCcw,
  ScanLine,
  Sun,
  TrainFront,
  UserCheck,
} from "lucide-react";
import { CorridorId, DatabaseState } from "@/lib/types";
import { CommuterView } from "./CommuterView";
import { CorporateDashboard } from "./CorporateDashboard";
import { DriverConsole } from "./DriverConsole";
import { EaseLogo } from "./EaseLogo";

interface AppShellProps {
  initialState: DatabaseState;
}

type RoleTab = "commuter" | "driver" | "ops";
type ThemeMode = "dark" | "light";

export function AppShell({ initialState }: AppShellProps) {
  const [db, setDb] = useState<DatabaseState>(initialState);
  const [roleTab, setRoleTab] = useState<RoleTab>("commuter");
  const [corridorId, setCorridorId] = useState<CorridorId>("kharadi-ramwadi");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  async function handleResetDemo() {
    setResetting(true);
    try {
      const res = await fetch("/api/state", { method: "DELETE" });
      if (res.ok) {
        const fresh = (await res.json()) as DatabaseState;
        setDb(fresh);
      }
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors">
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <EaseLogo size={40} className="shrink-0 shadow-sm" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-wider text-[var(--text-primary)]">
                  {db.brand.name}
                </h1>
                <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[#7aa4e8]">
                  PUNE METRO FEEDER
                </span>
              </div>
              <p className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                <TrainFront className="h-3 w-3 text-[var(--accent)]" />
                {db.brand.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Corridor Switcher */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
              <select
                aria-label="Select Pune Metro Corridor"
                value={corridorId}
                onChange={(e) => setCorridorId(e.target.value as CorridorId)}
                className="bg-transparent font-semibold text-[var(--text-primary)] outline-none"
              >
                {db.corridors.map((c) => (
                  <option
                    key={c.id}
                    value={c.id}
                    className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  >
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <nav className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                onClick={() => setRoleTab("commuter")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  roleTab === "commuter"
                    ? "bg-[var(--accent)] text-[#fdfdfe] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                Commuter App
              </button>
              <button
                type="button"
                onClick={() => setRoleTab("driver")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  roleTab === "driver"
                    ? "bg-[var(--accent)] text-[#fdfdfe] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <ScanLine className="h-3.5 w-3.5" />
                Driver Check-In
              </button>
              <button
                type="button"
                onClick={() => setRoleTab("ops")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  roleTab === "ops"
                    ? "bg-[var(--accent)] text-[#fdfdfe] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Ops & B2B Revenue
              </button>
            </nav>

            <button
              type="button"
              onClick={() =>
                setTheme((t) => (t === "dark" ? "light" : "dark"))
              }
              title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Theme`}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              disabled={resetting}
              onClick={handleResetDemo}
              title="Reset demo bookings & rides"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {roleTab === "commuter" && (
          <CommuterView
            db={db}
            corridorId={corridorId}
            onStateChange={setDb}
          />
        )}
        {roleTab === "driver" && (
          <DriverConsole db={db} onStateChange={setDb} />
        )}
        {roleTab === "ops" && (
          <CorporateDashboard db={db} onStateChange={setDb} />
        )}
      </main>
    </div>
  );
}
