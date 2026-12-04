"use client";

import { useState } from "react";
import {
  Bus,
  CheckCircle2,
  QrCode,
  ScanLine,
  ShieldCheck,
  Users,
} from "lucide-react";
import { DatabaseState } from "@/lib/types";

interface DriverConsoleProps {
  db: DatabaseState;
  onStateChange: (next: DatabaseState) => void;
}

export function DriverConsole({ db, onStateChange }: DriverConsoleProps) {
  const [selectedShuttleId, setSelectedShuttleId] = useState(
    db.shuttles[0]?.id || ""
  );
  const [scanCode, setScanCode] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedShuttle =
    db.shuttles.find((s) => s.id === selectedShuttleId) || db.shuttles[0];

  const manifestBookings = db.bookings.filter(
    (b) => !selectedShuttle || b.tripId === selectedShuttle.id
  );

  async function handleCheckIn(code: string) {
    if (!code.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check-in failed");
      onStateChange(data.state);
      setFeedback({
        type: "ok",
        text: `Checked in ${data.booking.passengerName} (${data.booking.code})`,
      });
      setScanCode("");
    } catch (e) {
      setFeedback({
        type: "err",
        text: e instanceof Error ? e.message : "Invalid booking code",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        {/* QR Scanner / Check-in Box */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <ScanLine className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Driver Boarding Check-In
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Scan or enter commuter QR code at Metro / IT Park gate
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCheckIn(scanCode);
            }}
            className="mt-4 flex gap-2"
          >
            <input
              type="text"
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value)}
              placeholder="e.g. PNQ-KRD-4812"
              className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5 font-mono text-sm uppercase text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#fdfdfe] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <QrCode className="h-4 w-4" />
              Verify
            </button>
          </form>

          {feedback && (
            <div
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                feedback.type === "ok"
                  ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/15 text-rose-300"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Quick-Verify Active Bookings
            </p>
            <div className="mt-2.5 space-y-2">
              {db.bookings.slice(0, 6).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {b.passengerName}{" "}
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        ({b.code})
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {b.pickupStop} → {b.dropStop}
                    </p>
                  </div>
                  {b.status === "BOARDED" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" />
                      Boarded
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCheckIn(b.code)}
                      className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-[#fdfdfe] hover:bg-[var(--accent-hover)]"
                    >
                      Check In
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Shuttle Manifest View */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <Bus className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Live Shuttle Manifest
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Select a shuttle run to inspect passenger boarding status
                </p>
              </div>
            </div>

            <select
              value={selectedShuttleId}
              onChange={(e) => setSelectedShuttleId(e.target.value)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
            >
              {db.shuttles.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.departureTime} • {s.plateNumber} ({s.bookedSeats}/
                  {s.totalSeats})
                </option>
              ))}
            </select>
          </div>

          {selectedShuttle && (
            <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {selectedShuttle.routeLabel}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {selectedShuttle.metroSyncTag} • Driver:{" "}
                    {selectedShuttle.driverName}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                  <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {selectedShuttle.bookedSeats} / {selectedShuttle.totalSeats}{" "}
                  seats filled
                </span>
              </div>
            </div>
          )}

          <div className="mt-4 space-y-2.5">
            {manifestBookings.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-hairline)] py-8 text-center text-xs text-[var(--text-muted)]">
                No individual app bookings yet for this shuttle slot. Reserve a
                seat in the Commuter App tab to see it appear live here.
              </p>
            ) : (
              manifestBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {b.passengerName}
                      </span>
                      {b.corporateVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                          <ShieldCheck className="h-3 w-3" />
                          {b.companyName}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[var(--text-muted)]">
                      {b.pickupStop} → {b.dropStop} • Code:{" "}
                      <span className="font-mono font-semibold text-[var(--text-secondary)]">
                        {b.code}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      b.status === "BOARDED"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-amber-500/15 text-amber-400"
                    }`}
                  >
                    {b.status === "BOARDED" ? "Boarded" : "Awaiting Boarding"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
