"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Download,
  IndianRupee,
  Leaf,
  Plus,
  Server,
  TrendingUp,
  Users,
} from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { DatabaseState } from "@/lib/types";

interface CorporateDashboardProps {
  db: DatabaseState;
  onStateChange: (next: DatabaseState) => void;
}

export function CorporateDashboard({
  db,
  onStateChange,
}: CorporateDashboardProps) {
  const [showAddCorp, setShowAddCorp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infra, setInfra] = useState<{
    database: string;
    auth: string;
    payments: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setInfra(d);
      })
      .catch(() => {});
  }, []);
  const [corpForm, setCorpForm] = useState({
    companyName: "PubMatic India",
    domain: "pubmatic.com",
    itPark: "EON IT Park Phase 2, Kharadi",
    monthlySeatsPlan: 120,
  });

  const totalShuttleSeats = db.shuttles.reduce(
    (acc, s) => acc + s.totalSeats,
    0
  );
  const bookedShuttleSeats = db.shuttles.reduce(
    (acc, s) => acc + s.bookedSeats,
    0
  );
  const occupancyPct =
    totalShuttleSeats > 0
      ? Math.round((bookedShuttleSeats / totalShuttleSeats) * 100)
      : 0;

  const liveBookingRevenue = db.bookings.reduce(
    (acc, b) => acc + b.amountPaid,
    0
  );
  const passRevenue = db.passes.reduce((acc, p) => acc + p.priceInr, 0);
  const b2bMonthlyMrr = db.corporates.reduce(
    (acc, c) => acc + c.monthlySpendInr,
    0
  );
  const totalCorpCo2Kg = db.corporates.reduce(
    (acc, c) => acc + c.co2SavedKgMonth,
    0
  );
  const liveBookingsCo2Kg = db.bookings.reduce(
    (acc, b) => acc + b.co2SavedKg,
    0
  );
  const activeCorpEmployees = db.corporates.reduce(
    (acc, c) => acc + c.activeEmployees,
    0
  );

  const projectedB2cMonthly =
    bookedShuttleSeats * 49 * 22 + db.bookings.length * 12 * 22 + passRevenue;

  function exportEsgCsv() {
    const header = [
      "Company",
      "Domain",
      "IT Park",
      "Active Staff",
      "Seat Plan",
      "Monthly Revenue (INR)",
      "Scope 3 CO2 Saved (kg/month)",
    ];
    const rows = db.corporates.map((c) => [
      `"${c.companyName}"`,
      c.domain,
      `"${c.itPark}"`,
      String(c.activeEmployees),
      String(c.monthlySeatsPlan),
      String(c.monthlySpendInr),
      String(c.co2SavedKgMonth),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${db.brand.name.toLowerCase().replace(/\s+/g, "-")}-esg-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function submitCorporate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/corporates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not onboard partner");
      onStateChange(data.state);
      setShowAddCorp(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not onboard partner");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Production Stack Status */}
      {infra && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <Server className="h-4 w-4 text-[var(--accent)]" />
            <span>Production Runtime Status</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
              DB:{" "}
              <strong className="text-[var(--text-primary)]">
                {infra.database}
              </strong>
            </span>
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
              Auth:{" "}
              <strong className="text-[var(--text-primary)]">
                {infra.auth}
              </strong>
            </span>
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
              Payments:{" "}
              <strong className="text-[var(--text-primary)]">
                {infra.payments}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>B2B SaaS MRR (Pune)</span>
            <IndianRupee className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {BRAND_CONFIG.currency}
            {b2bMonthlyMrr.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-emerald-400">
            +{BRAND_CONFIG.currency}
            {projectedB2cMonthly.toLocaleString("en-IN")} projected B2C/mo
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Feeder Occupancy</span>
            <TrendingUp className="h-4 w-4 text-[#7aa4e8]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {occupancyPct}%
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {bookedShuttleSeats} / {totalShuttleSeats} seats reserved today
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Verified Commuters</span>
            <Users className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {(activeCorpEmployees + db.bookings.length).toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {db.bookings.length} live rides • {db.passes.length} active passes •{" "}
            {BRAND_CONFIG.currency}
            {(liveBookingRevenue + passRevenue).toLocaleString("en-IN")} collected
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Scope 3 CO₂ Avoided</span>
            <Leaf className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {((totalCorpCo2Kg + liveBookingsCo2Kg) / 1000).toFixed(1)} t
          </p>
          <p className="mt-1 text-xs text-emerald-400">
            ESG audit-ready monthly impact
          </p>
        </div>
      </div>

      {/* B2B Corporate Clients Table */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-4 w-4 text-[var(--accent)]" />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Corporate HR & ESG Accounts ({db.corporates.length} Partners)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                B2B seat subscriptions billed at {BRAND_CONFIG.currency}
                {BRAND_CONFIG.pricing.b2bSeatMonthly}/seat/month
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportEsgCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export ESG CSV
            </button>
            <button
              type="button"
              onClick={() => setShowAddCorp(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[#fdfdfe] hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Onboard Company
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="px-5 py-3 font-semibold">Campus</th>
                <th className="px-5 py-3 font-semibold">Active Staff</th>
                <th className="px-5 py-3 font-semibold">Seat Plan</th>
                <th className="px-5 py-3 font-semibold">Monthly Revenue</th>
                <th className="px-5 py-3 font-semibold">CO₂ Saved / Mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[var(--text-secondary)]">
              {db.corporates.map((corp) => (
                <tr
                  key={corp.id}
                  className="transition hover:bg-[var(--bg-elevated)]/70"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {corp.companyName}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      @{corp.domain}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">{corp.itPark}</td>
                  <td className="px-5 py-3.5 font-medium">
                    {corp.activeEmployees}
                  </td>
                  <td className="px-5 py-3.5">{corp.monthlySeatsPlan} seats</td>
                  <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                    {BRAND_CONFIG.currency}
                    {corp.monthlySpendInr.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-emerald-400">
                    {corp.co2SavedKgMonth.toLocaleString("en-IN")} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Onboard Corporate Modal */}
      {showAddCorp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={submitCorporate}
            className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Onboard B2B Corporate Account
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Adds an IT park employer subscription at {BRAND_CONFIG.currency}
              {BRAND_CONFIG.pricing.b2bSeatMonthly}/seat/month.
            </p>

            {error && (
              <p className="mt-3 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Company Name
                </label>
                <input
                  required
                  value={corpForm.companyName}
                  onChange={(e) =>
                    setCorpForm({ ...corpForm, companyName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Corporate Email Domain
                </label>
                <input
                  required
                  value={corpForm.domain}
                  onChange={(e) =>
                    setCorpForm({ ...corpForm, domain: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  placeholder="company.com"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Campus / IT Park
                </label>
                <input
                  required
                  value={corpForm.itPark}
                  onChange={(e) =>
                    setCorpForm({ ...corpForm, itPark: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Monthly Seats Plan
                </label>
                <input
                  required
                  type="number"
                  min={10}
                  max={5000}
                  value={corpForm.monthlySeatsPlan}
                  onChange={(e) =>
                    setCorpForm({
                      ...corpForm,
                      monthlySeatsPlan: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddCorp(false)}
                className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#fdfdfe] hover:bg-[var(--accent-hover)]"
              >
                {busy ? "Onboarding..." : "Add Corporate Partner"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
