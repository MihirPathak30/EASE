"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bus,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Filter,
  Navigation,
  Plus,
  ShieldCheck,
  Sparkles,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { runPaymentCheckout } from "@/lib/checkout";
import {
  Booking,
  CarpoolRide,
  CorridorId,
  DatabaseState,
  Direction,
  ShuttleTrip,
} from "@/lib/types";
import { QrPassCard } from "./QrPassCard";

interface CommuterViewProps {
  db: DatabaseState;
  corridorId: CorridorId;
  onStateChange: (next: DatabaseState) => void;
}

type SubTab = "shuttles" | "carpools" | "passes";

function isCorporateDomain(email: string): {
  verified: boolean;
  company: string;
} {
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2 || !parts[1]) {
    return { verified: false, company: "" };
  }
  const domain = parts[1];
  const verified = (
    BRAND_CONFIG.verifiedCorporateDomains as readonly string[]
  ).includes(domain);
  const base = domain.split(".")[0] || "";
  const company =
    base.length <= 3
      ? base.toUpperCase()
      : base.charAt(0).toUpperCase() + base.slice(1);
  return { verified, company };
}

export function CommuterView({
  db,
  corridorId,
  onStateChange,
}: CommuterViewProps) {
  const [subTab, setSubTab] = useState<SubTab>("shuttles");
  const [direction, setDirection] = useState<Direction>("TO_IT_PARK");
  const [selectedStopFilter, setSelectedStopFilter] = useState<string>("ALL");
  const [womenOnlyFilter, setWomenOnlyFilter] = useState(false);

  const [passengerName, setPassengerName] = useState("Mihir Kulkarni");
  const [passengerEmail, setPassengerEmail] = useState("mihir.k@barclays.com");

  const [bookingShuttle, setBookingShuttle] = useState<ShuttleTrip | null>(
    null
  );
  const [pickupStop, setPickupStop] = useState("");
  const [dropStop, setDropStop] = useState("");
  const [showPassModal, setShowPassModal] = useState(false);

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerForm, setOfferForm] = useState({
    driverName: "Mihir Kulkarni",
    driverEmail: "mihir.k@barclays.com",
    vehicle: "Tata Tiago EV",
    origin: "Viman Nagar / Ramwadi Metro",
    destinationStopId: "eon-phase-1",
    departureTime: "09:20 AM",
    farePerSeat: 50,
    seatsAvailable: 3,
    womenOnly: false,
    routeNote: "Via Kharadi Bypass; stops near WTC & EON Main Gate",
  });

  const [latestBooking, setLatestBooking] = useState<Booking | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpToken, setOtpToken] = useState("");
  const [otpStatus, setOtpStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeCorridor = useMemo(
    () => db.corridors.find((c) => c.id === corridorId) || db.corridors[0],
    [db.corridors, corridorId]
  );

  const corridorStops = useMemo(
    () => db.stops.filter((s) => s.corridorId === corridorId),
    [db.stops, corridorId]
  );

  const activePass = useMemo(() => {
    const email = passengerEmail.trim().toLowerCase();
    return db.passes.find(
      (p) =>
        p.holderEmail === email &&
        p.corridorId === corridorId &&
        p.status === "ACTIVE"
    );
  }, [db.passes, passengerEmail, corridorId]);

  const corpCheck = useMemo(
    () => isCorporateDomain(passengerEmail),
    [passengerEmail]
  );

  const filteredShuttles = useMemo(() => {
    return db.shuttles.filter((s) => {
      if (s.corridorId !== corridorId) return false;
      if (s.direction !== direction) return false;
      if (selectedStopFilter !== "ALL") {
        const stopObj = corridorStops.find((st) => st.id === selectedStopFilter);
        if (stopObj && !s.stops.includes(stopObj.shortName)) return false;
      }
      return true;
    });
  }, [db.shuttles, corridorId, corridorStops, direction, selectedStopFilter]);

  const filteredCarpools = useMemo(() => {
    return db.carpools.filter((c) => {
      if (c.corridorId !== corridorId) return false;
      if (womenOnlyFilter && !c.womenOnly) return false;
      if (
        selectedStopFilter !== "ALL" &&
        c.destinationStopId !== selectedStopFilter
      ) {
        return false;
      }
      return true;
    });
  }, [db.carpools, corridorId, womenOnlyFilter, selectedStopFilter]);

  const corridorBookings = useMemo(
    () => db.bookings.filter((b) => b.corridorId === corridorId),
    [db.bookings, corridorId]
  );

  function openShuttleBooking(shuttle: ShuttleTrip) {
    setError(null);
    setBookingShuttle(shuttle);
    setPickupStop(shuttle.stops[0] || "");
    setDropStop(shuttle.stops[shuttle.stops.length - 1] || "");
  }

  async function confirmShuttleBooking() {
    if (!bookingShuttle) return;
    setBusy(true);
    setError(null);
    try {
      let data: { booking: Booking; state: DatabaseState };
      if (activePass) {
        const res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "FEEDER_SINGLE",
            tripId: bookingShuttle.id,
            passengerName,
            passengerEmail,
            pickupStop,
            dropStop,
            useMonthlyPass: true,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Booking failed");
        data = json;
      } else {
        data = (await runPaymentCheckout({
          purpose: "BOOKING",
          brandName: db.brand.name,
          description: bookingShuttle.routeLabel,
          passengerName,
          passengerEmail,
          tripId: bookingShuttle.id,
          kind: "FEEDER_SINGLE",
          payloadForVerify: {
            kind: "FEEDER_SINGLE",
            tripId: bookingShuttle.id,
            passengerName,
            passengerEmail,
            pickupStop,
            dropStop,
            useMonthlyPass: false,
          },
        })) as { booking: Booking; state: DatabaseState };
      }
      onStateChange(data.state);
      setLatestBooking(data.booking);
      setBookingShuttle(null);
      setSubTab("passes");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed");
    } finally {
      setBusy(false);
    }
  }

  async function buyMonthlyPass() {
    setBusy(true);
    setError(null);
    try {
      const data = (await runPaymentCheckout({
        purpose: "PASS",
        brandName: db.brand.name,
        description: `30-Day Monthly Pass (${activeCorridor.label})`,
        passengerName,
        passengerEmail,
        payloadForVerify: {
          holderName: passengerName,
          holderEmail: passengerEmail,
          corridorId,
        },
      })) as { pass: { code: string; validUntil: string }; state: DatabaseState };
      onStateChange(data.state);
      setPassSuccess(
        `Monthly Pass ${data.pass.code} activated until ${data.pass.validUntil}! Shuttle bookings are now ₹0.`
      );
      setShowPassModal(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not issue pass");
    } finally {
      setBusy(false);
    }
  }

  async function sendEmailOtp() {
    setBusy(true);
    setOtpStatus(null);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email: passengerEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "OTP send failed");
      setOtpStatus(data.message);
      if (data.mode === "supabase-otp") {
        setOtpModalOpen(true);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send OTP");
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          email: passengerEmail,
          token: otpToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP");
      setOtpStatus(data.message);
      setOtpModalOpen(false);
      setOtpToken("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setBusy(false);
    }
  }

  async function bookCarpoolSeat(ride: CarpoolRide) {
    setBusy(true);
    setError(null);
    try {
      const data = (await runPaymentCheckout({
        purpose: "BOOKING",
        brandName: db.brand.name,
        description: `${ride.driverName} • ${ride.company} Carpool`,
        passengerName,
        passengerEmail,
        tripId: ride.id,
        kind: "CARPOOL",
        payloadForVerify: {
          kind: "CARPOOL",
          tripId: ride.id,
          passengerName,
          passengerEmail,
          pickupStop: ride.origin,
          dropStop: ride.destinationName,
        },
      })) as { booking: Booking; state: DatabaseState };
      onStateChange(data.state);
      setLatestBooking(data.booking);
      setSubTab("passes");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Carpool booking failed");
    } finally {
      setBusy(false);
    }
  }

  async function submitOfferCarpool(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/carpools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...offerForm, corridorId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not publish ride");
      onStateChange(data.state);
      setShowOfferModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish ride");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Responsive Corridor Route Strip */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <TrainFront className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {activeCorridor.label}
                </h2>
                <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[#7aa4e8]">
                  {activeCorridor.lineBadge}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {activeCorridor.summary} Click any stop to filter rides.
              </p>
            </div>
          </div>
          {selectedStopFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setSelectedStopFilter("ALL")}
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Show all stops
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {corridorStops.map((stop, index) => {
            const active = selectedStopFilter === stop.id;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() =>
                  setSelectedStopFilter(active ? "ALL" : stop.id)
                }
                className={`flex flex-col rounded-xl border p-2.5 text-left transition ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide">
                  <span
                    className={
                      stop.zone === "METRO"
                        ? "text-[#7aa4e8]"
                        : stop.zone === "IT_PARK"
                        ? "text-emerald-400"
                        : "text-[var(--text-muted)]"
                    }
                  >
                    {stop.zone.replace("_", " ")}
                  </span>
                  <span className="text-[var(--text-muted)]">#{index + 1}</span>
                </div>
                <span className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                  {stop.shortName}
                </span>
                <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {stop.kmFromOrigin === 0
                    ? "Origin Metro"
                    : `${stop.kmFromOrigin} km • ${stop.etaMinsFromOrigin} min`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Commuter Identity & Monthly Pass Checkout Bar */}
      <div className="grid gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-sm lg:grid-cols-[1fr_1.3fr_auto] lg:items-end">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Commuter Name
          </label>
          <input
            type="text"
            value={passengerName}
            onChange={(e) => setPassengerName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            placeholder="Your full name"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Work Email (Trust Verification)
            </label>
            {corpCheck.verified ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified ({corpCheck.company})
              </span>
            ) : (
              <span className="text-[11px] text-amber-400">
                Try @barclays.com, @zs.com, @infosys.com
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="email"
              value={passengerEmail}
              onChange={(e) => setPassengerEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              placeholder="name@company.com"
            />
            <button
              type="button"
              disabled={busy}
              onClick={sendEmailOtp}
              className="mt-1 shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              Verify OTP
            </button>
          </div>
          {otpStatus && (
            <p className="mt-1 text-[11px] text-[#7aa4e8]">{otpStatus}</p>
          )}
        </div>

        {activePass ? (
          <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Pass Active ({activePass.code}) • Rides {BRAND_CONFIG.currency}0
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowPassModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#fdfdfe] shadow-sm transition hover:bg-[var(--accent-hover)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Buy Monthly Pass ({BRAND_CONFIG.currency}
            {BRAND_CONFIG.pricing.feederMonthlyPass})
          </button>
        )}
      </div>

      {passSuccess && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{passSuccess}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setSubTab("shuttles")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === "shuttles"
                ? "bg-[var(--accent)] text-[#fdfdfe]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Bus className="h-3.5 w-3.5" />
            Metro Feeder Shuttles ({filteredShuttles.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("carpools")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === "carpools"
                ? "bg-[var(--accent)] text-[#fdfdfe]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Car className="h-3.5 w-3.5" />
            Verified Carpool ({filteredCarpools.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("passes")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === "passes"
                ? "bg-[var(--accent)] text-[#fdfdfe]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Ticket className="h-3.5 w-3.5" />
            My QR Passes ({corridorBookings.length})
          </button>
        </div>

        {subTab === "shuttles" && (
          <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs font-medium shadow-sm">
            <button
              type="button"
              onClick={() => setDirection("TO_IT_PARK")}
              className={`rounded-lg px-3 py-1.5 transition ${
                direction === "TO_IT_PARK"
                  ? "bg-[var(--accent)] text-[#fdfdfe]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Morning: Metro → IT Parks
            </button>
            <button
              type="button"
              onClick={() => setDirection("TO_METRO")}
              className={`rounded-lg px-3 py-1.5 transition ${
                direction === "TO_METRO"
                  ? "bg-[var(--accent)] text-[#fdfdfe]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Evening: IT Parks → Metro
            </button>
          </div>
        )}

        {subTab === "carpools" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWomenOnlyFilter((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                womenOnlyFilter
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[#7aa4e8]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              Women-Only Filter
            </button>
            <button
              type="button"
              onClick={() => {
                setOfferForm((f) => ({
                  ...f,
                  destinationStopId:
                    corridorStops[corridorStops.length - 1]?.id || "eon-phase-1",
                  origin:
                    corridorId === "hinjewadi-line3"
                      ? "Balewadi / Wipro Circle Metro"
                      : "Viman Nagar / Ramwadi Metro",
                }));
                setShowOfferModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[#fdfdfe] shadow-sm transition hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Offer a Ride
            </button>
          </div>
        )}
      </div>

      {/* Tab 1: Feeder Shuttles */}
      {subTab === "shuttles" && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredShuttles.map((shuttle) => {
            const seatsLeft = shuttle.totalSeats - shuttle.bookedSeats;
            const full = seatsLeft <= 0;
            return (
              <div
                key={shuttle.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm transition hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[#7aa4e8]">
                      <TrainFront className="h-3 w-3" />
                      {shuttle.metroSyncTag}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        shuttle.status === "BOARDING"
                          ? "bg-amber-500/15 text-amber-400"
                          : shuttle.status === "IN_TRANSIT"
                          ? "bg-[var(--accent-soft)] text-[#7aa4e8]"
                          : "bg-emerald-500/15 text-emerald-400"
                      }`}
                    >
                      {shuttle.status === "BOARDING"
                        ? "Boarding Now"
                        : shuttle.status === "IN_TRANSIT"
                        ? "In Transit"
                        : "On Time"}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                    {shuttle.routeLabel}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {shuttle.vehicleType} • {shuttle.plateNumber} • Driver:{" "}
                    {shuttle.driverName}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {shuttle.departureTime} → {shuttle.etaArrival}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      {seatsLeft} of {shuttle.totalSeats} seats left
                    </span>
                  </div>

                  {/* Live Route Progress Tracker */}
                  <div className="mt-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1 text-[#7aa4e8]">
                        <Navigation className="h-3 w-3" />
                        Live Corridor Position
                      </span>
                      <span>
                        At{" "}
                        {shuttle.stops[shuttle.currentStopIndex] ||
                          shuttle.stops[0]}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {shuttle.stops.map((s, idx) => {
                        const isCurrent = idx === shuttle.currentStopIndex;
                        const passed = idx < shuttle.currentStopIndex;
                        return (
                          <span
                            key={s}
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              isCurrent
                                ? "bg-[var(--accent)] text-[#fdfdfe]"
                                : passed
                                ? "bg-[var(--bg-subtle)] text-[var(--text-muted)] line-through"
                                : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                            }`}
                          >
                            {s}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3.5">
                  <div>
                    <span className="text-lg font-bold text-[var(--text-primary)]">
                      {activePass
                        ? `${BRAND_CONFIG.currency}0`
                        : `${BRAND_CONFIG.currency}${shuttle.fareSingle}`}
                    </span>
                    <span className="ml-1 text-xs text-[var(--text-muted)]">
                      {activePass ? "covered by Pass" : "/ guaranteed seat"}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={full}
                    onClick={() => openShuttleBooking(shuttle)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#fdfdfe] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {full ? "Full" : "Reserve Seat"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Verified Corporate Carpools */}
      {subTab === "carpools" && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredCarpools.map((ride) => {
            const totalPrice = ride.farePerSeat + ride.platformFee;
            const full = ride.seatsAvailable <= 0;
            return (
              <div
                key={ride.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm transition hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[#7aa4e8]">
                        {ride.driverName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {ride.driverName}
                          </span>
                          {ride.verified && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                              <ShieldCheck className="h-3 w-3" />
                              {ride.company}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {ride.vehicle}
                        </p>
                      </div>
                    </div>
                    {ride.womenOnly && (
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[#7aa4e8]">
                        Women-Only
                      </span>
                    )}
                  </div>

                  <div className="mt-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-xs">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {ride.origin} → {ride.destinationName}
                    </p>
                    <p className="mt-1 text-[var(--text-muted)]">
                      {ride.routeNote}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Departs {ride.departureTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      {ride.seatsAvailable}{" "}
                      {ride.seatsAvailable === 1 ? "seat" : "seats"} available
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3.5">
                  <div>
                    <span className="text-lg font-bold text-[var(--text-primary)]">
                      {BRAND_CONFIG.currency}
                      {totalPrice}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">
                      ({BRAND_CONFIG.currency}
                      {ride.farePerSeat} share + {BRAND_CONFIG.currency}
                      {ride.platformFee} fee)
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={full || busy}
                    onClick={() => bookCarpoolSeat(ride)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#fdfdfe] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {full ? "Full" : "Book Seat"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: My QR Passes */}
      {subTab === "passes" && (
        <div className="space-y-4">
          {latestBooking && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Seat confirmed! Show QR code{" "}
                <strong className="whitespace-nowrap">
                  {latestBooking.code}
                </strong>{" "}
                at boarding (or verify it in the Driver Check-In tab).
              </span>
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            {corridorBookings.map((booking) => (
              <QrPassCard
                key={booking.id}
                booking={booking}
                brandName={db.brand.name}
              />
            ))}
          </div>
        </div>
      )}

      {/* Shuttle Stop Selection & UPI Checkout Modal */}
      {bookingShuttle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Confirm Feeder Seat & Checkout
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {bookingShuttle.routeLabel} • {bookingShuttle.departureTime}
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Pickup Stop
                </label>
                <select
                  value={pickupStop}
                  onChange={(e) => setPickupStop(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {bookingShuttle.stops.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Drop Stop
                </label>
                <select
                  value={dropStop}
                  onChange={(e) => setDropStop(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {bookingShuttle.stops.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-xs text-[var(--text-secondary)]">
                <div className="flex justify-between">
                  <span>Passenger</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {passengerName}
                  </span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span>Payment Method</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {activePass
                      ? `Monthly Pass (${activePass.code})`
                      : "UPI Intent (GPay / PhonePe)"}
                  </span>
                </div>
                <div className="mt-1.5 flex justify-between border-t border-[var(--border-hairline)] pt-1.5">
                  <span>Total Payable</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {activePass
                      ? `${BRAND_CONFIG.currency}0`
                      : `${BRAND_CONFIG.currency}${bookingShuttle.fareSingle}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingShuttle(null)}
                className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmShuttleBooking}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#fdfdfe] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <CreditCard className="h-3.5 w-3.5" />
                {busy ? "Confirming..." : "Pay & Generate QR Pass"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Feeder Pass Purchase Modal */}
      {showPassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Activate EASE Monthly Pass
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Unlimited peak & off-peak feeder shuttles on{" "}
              <strong className="text-[var(--text-primary)]">
                {activeCorridor.label}
              </strong>{" "}
              for 30 days.
            </p>

            <div className="mt-4 space-y-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
              <div className="flex justify-between">
                <span>Pass Holder</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {passengerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Work Email</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {passengerEmail}
                </span>
              </div>
              <div className="flex justify-between">
                <span>UPI Checkout</span>
                <span className="font-mono text-[11px] text-[#7aa4e8]">
                  upi://pay?am={BRAND_CONFIG.pricing.feederMonthlyPass}&cu=INR
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-hairline)] pt-2 text-sm font-bold text-[var(--text-primary)]">
                <span>30-Day Pass Price</span>
                <span>
                  {BRAND_CONFIG.currency}
                  {BRAND_CONFIG.pricing.feederMonthlyPass}
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPassModal(false)}
                className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={buyMonthlyPass}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#fdfdfe] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {busy
                  ? "Activating..."
                  : `Pay ${BRAND_CONFIG.currency}${BRAND_CONFIG.pricing.feederMonthlyPass} & Activate`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Corporate Email OTP Verification Modal */}
      {otpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={verifyEmailOtp}
            className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Enter Email OTP
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Enter the 6-digit verification code sent to{" "}
              <strong className="text-[var(--text-primary)]">
                {passengerEmail}
              </strong>
              .
            </p>
            <input
              required
              type="text"
              value={otpToken}
              onChange={(e) => setOtpToken(e.target.value)}
              placeholder="123456"
              className="mt-4 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2.5 text-center font-mono text-base tracking-widest text-[var(--text-primary)]"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOtpModalOpen(false)}
                className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#fdfdfe]"
              >
                {busy ? "Verifying..." : "Verify Code"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Offer a Carpool Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={submitOfferCarpool}
            className="w-full max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Publish Verified Carpool Ride
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Split fuel/EV costs with verified {activeCorridor.label} commuters.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Your Name
                </label>
                <input
                  required
                  value={offerForm.driverName}
                  onChange={(e) =>
                    setOfferForm({ ...offerForm, driverName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Work Email
                </label>
                <input
                  required
                  type="email"
                  value={offerForm.driverEmail}
                  onChange={(e) =>
                    setOfferForm({ ...offerForm, driverEmail: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Vehicle Model
                </label>
                <input
                  required
                  value={offerForm.vehicle}
                  onChange={(e) =>
                    setOfferForm({ ...offerForm, vehicle: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Pickup Origin
                </label>
                <input
                  required
                  value={offerForm.origin}
                  onChange={(e) =>
                    setOfferForm({ ...offerForm, origin: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Destination Hub
                </label>
                <select
                  value={offerForm.destinationStopId}
                  onChange={(e) =>
                    setOfferForm({
                      ...offerForm,
                      destinationStopId: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {corridorStops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Departure Time
                </label>
                <input
                  required
                  value={offerForm.departureTime}
                  onChange={(e) =>
                    setOfferForm({
                      ...offerForm,
                      departureTime: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Seat Share ({BRAND_CONFIG.currency})
                </label>
                <input
                  type="number"
                  min={25}
                  max={150}
                  value={offerForm.farePerSeat}
                  onChange={(e) =>
                    setOfferForm({
                      ...offerForm,
                      farePerSeat: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Seats Available
                </label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={offerForm.seatsAvailable}
                  onChange={(e) =>
                    setOfferForm({
                      ...offerForm,
                      seatsAvailable: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Pickup Note
              </label>
              <input
                value={offerForm.routeNote}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, routeNote: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <label className="mt-3 flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={offerForm.womenOnly}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, womenOnly: e.target.checked })
                }
                className="rounded border-[var(--border-hairline)] accent-[var(--accent)]"
              />
              Women-only verified carpool
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#fdfdfe] hover:bg-[var(--accent-hover)]"
              >
                {busy ? "Publishing..." : "Publish Ride"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
