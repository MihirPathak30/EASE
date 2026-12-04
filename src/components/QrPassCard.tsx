"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { generatePassMatrix } from "@/lib/qr";
import { Booking } from "@/lib/types";
import { EaseLogo } from "./EaseLogo";

interface QrPassCardProps {
  booking: Booking;
  brandName?: string;
}

export function QrPassCard({ booking, brandName }: QrPassCardProps) {
  const [sosSent, setSosSent] = useState(false);
  const [shared, setShared] = useState(false);
  const matrix = generatePassMatrix(`${booking.code}|${booking.tripId}`);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <EaseLogo size={28} />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              {brandName || BRAND_CONFIG.name} • Boarding Pass
            </p>
            <p className="font-mono text-sm font-bold text-[var(--text-primary)]">
              {booking.code}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            booking.status === "BOARDED"
              ? "bg-emerald-500/15 text-emerald-400"
              : "bg-[var(--accent-soft)] text-[#7aa4e8]"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {booking.status === "BOARDED" ? "Boarded" : "Confirmed"}
        </span>
      </div>

      <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Trip</p>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {booking.tripTitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
              {booking.pickupStop} → {booking.dropStop}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
              {booking.departureTime}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {booking.passengerName}
            </span>
            {booking.corporateVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                Verified • {booking.companyName}
              </span>
            ) : (
              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                {booking.passengerEmail}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShared(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Share2 className="h-3.5 w-3.5" />
              {shared ? "Live Link Copied" : "Share Live Trip"}
            </button>
            <button
              type="button"
              onClick={() => setSosSent(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/20"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              {sosSent ? "SOS Alert Ready" : "Safety SOS"}
            </button>
            <span className="ml-auto text-xs font-semibold text-[var(--text-primary)]">
              {booking.amountPaid === 0
                ? "Monthly Pass"
                : `Paid ${BRAND_CONFIG.currency}${booking.amountPaid}`}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3">
          <svg
            width="102"
            height="102"
            viewBox={`0 0 ${matrix.length} ${matrix.length}`}
            className="rounded bg-[#fdfdfe] p-1"
            aria-label={`QR code for ${booking.code}`}
          >
            {matrix.map((row, rIdx) =>
              row.map((filled, cIdx) =>
                filled ? (
                  <rect
                    key={`${rIdx}-${cIdx}`}
                    x={cIdx}
                    y={rIdx}
                    width="1"
                    height="1"
                    fill="#121317"
                  />
                ) : null
              )
            )}
          </svg>
          <span className="mt-1.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)]">
            SCAN AT BOARDING
          </span>
        </div>
      </div>
    </div>
  );
}
