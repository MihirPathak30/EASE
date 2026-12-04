import { promises as fs } from "fs";
import path from "path";
import { BRAND_CONFIG } from "@/config/brand";
import { INITIAL_SEED } from "./seed";
import { getSupabaseServerClient } from "./supabase";
import {
  Booking,
  BookingKind,
  BrandSettings,
  CarpoolRide,
  CorporateAccount,
  CorridorId,
  DatabaseState,
  MonthlyPass,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

async function ensureLocalDb(): Promise<DatabaseState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    if (!parsed.brand || !parsed.corridors || !parsed.passes) {
      const merged: DatabaseState = {
        ...structuredClone(INITIAL_SEED),
        ...parsed,
        brand: parsed.brand || structuredClone(INITIAL_SEED.brand),
        corridors: parsed.corridors || structuredClone(INITIAL_SEED.corridors),
        passes: parsed.passes || structuredClone(INITIAL_SEED.passes),
      };
      await saveLocalDb(merged);
      return merged;
    }
    return parsed as DatabaseState;
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(INITIAL_SEED, null, 2), "utf-8");
    return structuredClone(INITIAL_SEED);
  }
}

async function saveLocalDb(state: DatabaseState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(state, null, 2), "utf-8");
}

async function getSupabaseDb(): Promise<DatabaseState> {
  const sb = getSupabaseServerClient();
  if (!sb) return ensureLocalDb();

  const [
    brandRes,
    corridorsRes,
    stopsRes,
    shuttlesRes,
    carpoolsRes,
    bookingsRes,
    passesRes,
    corporatesRes,
  ] = await Promise.all([
    sb.from("brand_settings").select("*").eq("id", "default").maybeSingle(),
    sb.from("corridors").select("*"),
    sb.from("corridor_stops").select("*").order("sort_order", { ascending: true }),
    sb.from("shuttles").select("*").order("departure_time", { ascending: true }),
    sb.from("carpools").select("*").order("created_at", { ascending: false }),
    sb.from("bookings").select("*").order("created_at", { ascending: false }),
    sb.from("monthly_passes").select("*").order("created_at", { ascending: false }),
    sb.from("corporates").select("*").order("created_at", { ascending: false }),
  ]);

  if (corridorsRes.error || stopsRes.error || shuttlesRes.error) {
    throw new Error(
      corridorsRes.error?.message ||
        stopsRes.error?.message ||
        shuttlesRes.error?.message ||
        "Failed to load Supabase data."
    );
  }

  return {
    brand: brandRes.data
      ? {
          name: brandRes.data.name,
          shortCode: brandRes.data.short_code,
          tagline: brandRes.data.tagline,
        }
      : structuredClone(INITIAL_SEED.brand),
    corridors: (corridorsRes.data || []).map((c) => ({
      id: c.id as CorridorId,
      label: c.label,
      lineBadge: c.line_badge,
      metroInterchange: c.metro_interchange,
      summary: c.summary,
    })),
    stops: (stopsRes.data || []).map((s) => ({
      id: s.id,
      corridorId: s.corridor_id as CorridorId,
      name: s.name,
      shortName: s.short_name,
      zone: s.zone,
      kmFromOrigin: Number(s.km_from_origin),
      etaMinsFromOrigin: Number(s.eta_mins_from_origin),
    })),
    shuttles: (shuttlesRes.data || []).map((s) => ({
      id: s.id,
      corridorId: s.corridor_id as CorridorId,
      routeLabel: s.route_label,
      direction: s.direction,
      metroSyncTag: s.metro_sync_tag,
      departureTime: s.departure_time,
      etaArrival: s.eta_arrival,
      vehicleType: s.vehicle_type,
      plateNumber: s.plate_number,
      driverName: s.driver_name,
      originStopId: s.origin_stop_id,
      destinationStopId: s.destination_stop_id,
      stops: s.stops || [],
      totalSeats: Number(s.total_seats),
      bookedSeats: Number(s.booked_seats),
      fareSingle: Number(s.fare_single),
      status: s.status,
      currentStopIndex: Number(s.current_stop_index),
    })),
    carpools: (carpoolsRes.data || []).map((c) => ({
      id: c.id,
      corridorId: c.corridor_id as CorridorId,
      driverName: c.driver_name,
      company: c.company,
      emailDomain: c.email_domain,
      verified: Boolean(c.verified),
      vehicle: c.vehicle,
      origin: c.origin,
      destinationStopId: c.destination_stop_id,
      destinationName: c.destination_name,
      departureTime: c.departure_time,
      farePerSeat: Number(c.fare_per_seat),
      platformFee: Number(c.platform_fee),
      totalSeats: Number(c.total_seats),
      seatsAvailable: Number(c.seats_available),
      womenOnly: Boolean(c.women_only),
      routeNote: c.route_note,
    })),
    bookings: (bookingsRes.data || []).map((b) => ({
      id: b.id,
      code: b.code,
      corridorId: b.corridor_id as CorridorId,
      kind: b.kind,
      tripId: b.trip_id,
      tripTitle: b.trip_title,
      routeSummary: b.route_summary,
      departureTime: b.departure_time,
      passengerName: b.passenger_name,
      passengerEmail: b.passenger_email,
      companyName: b.company_name,
      corporateVerified: Boolean(b.corporate_verified),
      pickupStop: b.pickup_stop,
      dropStop: b.drop_stop,
      amountPaid: Number(b.amount_paid),
      paymentMethod: b.payment_method,
      razorpayOrderId: b.razorpay_order_id || undefined,
      razorpayPaymentId: b.razorpay_payment_id || undefined,
      co2SavedKg: Number(b.co2_saved_kg),
      status: b.status,
      createdAt: b.created_at,
    })),
    passes: (passesRes.data || []).map((p) => ({
      id: p.id,
      code: p.code,
      corridorId: p.corridor_id as CorridorId,
      holderName: p.holder_name,
      holderEmail: p.holder_email,
      companyName: p.company_name,
      priceInr: Number(p.price_inr),
      validUntil: p.valid_until,
      status: p.status,
      createdAt: p.created_at,
    })),
    corporates: (corporatesRes.data || []).map((c) => ({
      id: c.id,
      companyName: c.company_name,
      domain: c.domain,
      itPark: c.it_park,
      activeEmployees: Number(c.active_employees),
      monthlySeatsPlan: Number(c.monthly_seats_plan),
      monthlySpendInr: Number(c.monthly_spend_inr),
      co2SavedKgMonth: Number(c.co2_saved_kg_month),
    })),
  };
}

export async function getDb(): Promise<DatabaseState> {
  if (getSupabaseServerClient()) {
    return getSupabaseDb();
  }
  return ensureLocalDb();
}

export function verifyCorporateEmail(email: string): {
  verified: boolean;
  domain: string;
  companyName: string;
} {
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2 || !parts[1]) {
    return { verified: false, domain: "", companyName: "Personal" };
  }
  const domain = parts[1];
  const isVerified = (
    BRAND_CONFIG.verifiedCorporateDomains as readonly string[]
  ).includes(domain);

  const rawName = domain.split(".")[0] || "Corporate";
  const formatted =
    rawName.length <= 3
      ? rawName.toUpperCase()
      : rawName.charAt(0).toUpperCase() + rawName.slice(1);

  return {
    verified: isVerified,
    domain,
    companyName: isVerified ? formatted : "Unverified Domain",
  };
}

export async function updateBrandSettings(
  input: Partial<BrandSettings>
): Promise<DatabaseState> {
  const sb = getSupabaseServerClient();
  if (sb) {
    const current = await getSupabaseDb();
    const nextName = input.name?.trim() || current.brand.name;
    const nextShort =
      input.shortCode?.trim().toUpperCase().slice(0, 3) ||
      nextName
        .split(/\s+/)
        .map((w) => w[0] || "")
        .join("")
        .toUpperCase()
        .slice(0, 2) ||
      "EA";
    const nextTagline = input.tagline?.trim() || current.brand.tagline;

    await sb.from("brand_settings").upsert({
      id: "default",
      name: nextName,
      short_code: nextShort,
      tagline: nextTagline,
      updated_at: new Date().toISOString(),
    });
    return getSupabaseDb();
  }

  const state = await ensureLocalDb();
  const nextName = input.name?.trim() || state.brand.name;
  const computedShort = nextName
    .split(/\s+/)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase()
    .slice(0, 2);

  state.brand = {
    name: nextName,
    shortCode:
      input.shortCode?.trim().toUpperCase().slice(0, 3) ||
      computedShort ||
      "EA",
    tagline: input.tagline?.trim() || state.brand.tagline,
  };
  await saveLocalDb(state);
  return state;
}

export async function purchaseMonthlyPass(input: {
  holderName: string;
  holderEmail: string;
  corridorId: CorridorId;
  razorpayPaymentId?: string;
}): Promise<{ pass: MonthlyPass; state: DatabaseState }> {
  const normalizedEmail = input.holderEmail.trim().toLowerCase();
  const corp = verifyCorporateEmail(normalizedEmail);
  const validDate = new Date();
  validDate.setDate(validDate.getDate() + 30);

  const pass: MonthlyPass = {
    id: `pass-${Date.now()}`,
    code: `PASS-${Math.floor(1000 + Math.random() * 9000)}`,
    corridorId: input.corridorId,
    holderName: input.holderName.trim(),
    holderEmail: normalizedEmail,
    companyName: corp.verified ? corp.companyName : "Individual",
    priceInr: BRAND_CONFIG.pricing.feederMonthlyPass,
    validUntil: validDate.toISOString().slice(0, 10),
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  const sb = getSupabaseServerClient();
  if (sb) {
    const { data: existing } = await sb
      .from("monthly_passes")
      .select("*")
      .eq("holder_email", normalizedEmail)
      .eq("corridor_id", input.corridorId)
      .eq("status", "ACTIVE")
      .maybeSingle();

    if (existing) {
      const state = await getSupabaseDb();
      return {
        pass: {
          id: existing.id,
          code: existing.code,
          corridorId: existing.corridor_id as CorridorId,
          holderName: existing.holder_name,
          holderEmail: existing.holder_email,
          companyName: existing.company_name,
          priceInr: Number(existing.price_inr),
          validUntil: existing.valid_until,
          status: existing.status,
          createdAt: existing.created_at,
        },
        state,
      };
    }

    const { error } = await sb.from("monthly_passes").insert({
      id: pass.id,
      code: pass.code,
      corridor_id: pass.corridorId,
      holder_name: pass.holderName,
      holder_email: pass.holderEmail,
      company_name: pass.companyName,
      price_inr: pass.priceInr,
      valid_until: pass.validUntil,
      status: pass.status,
      razorpay_payment_id: input.razorpayPaymentId || null,
      created_at: pass.createdAt,
    });
    if (error) throw new Error(error.message);
    return { pass, state: await getSupabaseDb() };
  }

  const state = await ensureLocalDb();
  const existing = state.passes.find(
    (p) =>
      p.holderEmail === normalizedEmail &&
      p.corridorId === input.corridorId &&
      p.status === "ACTIVE"
  );
  if (existing) {
    return { pass: existing, state };
  }

  state.passes.unshift(pass);
  await saveLocalDb(state);
  return { pass, state };
}

export async function createBooking(input: {
  kind: BookingKind;
  tripId: string;
  passengerName: string;
  passengerEmail: string;
  pickupStop: string;
  dropStop: string;
  useMonthlyPass?: boolean;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}): Promise<{ booking: Booking; state: DatabaseState }> {
  const normalizedEmail = input.passengerEmail.trim().toLowerCase();
  const corp = verifyCorporateEmail(normalizedEmail);
  const code = `PNQ-KRD-${Math.floor(1000 + Math.random() * 9000)}`;

  const sb = getSupabaseServerClient();
  if (sb) {
    const current = await getSupabaseDb();
    let tripTitle = "";
    let routeSummary = `${input.pickupStop} → ${input.dropStop}`;
    let departureTime = "";
    let amountPaid = 0;
    let corridorId: CorridorId = "kharadi-ramwadi";
    let paymentMethod: Booking["paymentMethod"] = input.razorpayPaymentId
      ? "RAZORPAY"
      : "UPI_INTENT";

    if (input.kind === "CARPOOL") {
      const ride = current.carpools.find((c) => c.id === input.tripId);
      if (!ride) throw new Error("Carpool ride not found.");
      const { data: reserved, error } = await sb.rpc("reserve_carpool_seat", {
        p_carpool_id: ride.id,
      });
      if (error || !reserved) throw new Error("No seats left on this carpool.");
      corridorId = ride.corridorId;
      tripTitle = `${ride.driverName} • ${ride.company} Carpool`;
      routeSummary = `${ride.origin} → ${ride.destinationName}`;
      departureTime = ride.departureTime;
      amountPaid = ride.farePerSeat + ride.platformFee;
    } else {
      const shuttle = current.shuttles.find((s) => s.id === input.tripId);
      if (!shuttle) throw new Error("Shuttle trip not found.");
      const { data: reserved, error } = await sb.rpc("reserve_shuttle_seat", {
        p_shuttle_id: shuttle.id,
      });
      if (error || !reserved) throw new Error("This shuttle is currently full.");
      corridorId = shuttle.corridorId;
      tripTitle = shuttle.routeLabel;
      departureTime = shuttle.departureTime;

      const hasActivePass =
        Boolean(input.useMonthlyPass) ||
        current.passes.some(
          (p) =>
            p.holderEmail === normalizedEmail &&
            p.corridorId === corridorId &&
            p.status === "ACTIVE"
        );
      if (hasActivePass) {
        amountPaid = 0;
        paymentMethod = "MONTHLY_PASS";
      } else {
        amountPaid = shuttle.fareSingle;
      }
    }

    const booking: Booking = {
      id: `bk-${Date.now()}`,
      code,
      corridorId,
      kind: paymentMethod === "MONTHLY_PASS" ? "FEEDER_PASS" : input.kind,
      tripId: input.tripId,
      tripTitle,
      routeSummary,
      departureTime,
      passengerName: input.passengerName.trim(),
      passengerEmail: normalizedEmail,
      companyName: corp.companyName,
      corporateVerified: corp.verified,
      pickupStop: input.pickupStop,
      dropStop: input.dropStop,
      amountPaid,
      paymentMethod,
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      co2SavedKg: input.kind === "CARPOOL" ? 1.8 : 1.4,
      status: "CONFIRMED",
      createdAt: new Date().toISOString(),
    };

    const { error } = await sb.from("bookings").insert({
      id: booking.id,
      code: booking.code,
      corridor_id: booking.corridorId,
      kind: booking.kind,
      trip_id: booking.tripId,
      trip_title: booking.tripTitle,
      route_summary: booking.routeSummary,
      departure_time: booking.departureTime,
      passenger_name: booking.passengerName,
      passenger_email: booking.passengerEmail,
      company_name: booking.companyName,
      corporate_verified: booking.corporateVerified,
      pickup_stop: booking.pickupStop,
      drop_stop: booking.dropStop,
      amount_paid: booking.amountPaid,
      payment_method: booking.paymentMethod,
      razorpay_order_id: booking.razorpayOrderId || null,
      razorpay_payment_id: booking.razorpayPaymentId || null,
      co2_saved_kg: booking.co2SavedKg,
      status: booking.status,
      created_at: booking.createdAt,
    });
    if (error) throw new Error(error.message);

    return { booking, state: await getSupabaseDb() };
  }

  const state = await ensureLocalDb();
  let tripTitle = "";
  let routeSummary = `${input.pickupStop} → ${input.dropStop}`;
  let departureTime = "";
  let amountPaid = 0;
  let corridorId: CorridorId = "kharadi-ramwadi";
  let paymentMethod: Booking["paymentMethod"] = input.razorpayPaymentId
    ? "RAZORPAY"
    : "UPI_INTENT";

  if (input.kind === "CARPOOL") {
    const ride = state.carpools.find((c) => c.id === input.tripId);
    if (!ride) throw new Error("Carpool ride not found.");
    if (ride.seatsAvailable <= 0) {
      throw new Error("No seats left on this carpool ride.");
    }
    ride.seatsAvailable -= 1;
    corridorId = ride.corridorId;
    tripTitle = `${ride.driverName} • ${ride.company} Carpool`;
    routeSummary = `${ride.origin} → ${ride.destinationName}`;
    departureTime = ride.departureTime;
    amountPaid = ride.farePerSeat + ride.platformFee;
  } else {
    const shuttle = state.shuttles.find((s) => s.id === input.tripId);
    if (!shuttle) throw new Error("Shuttle trip not found.");
    if (shuttle.bookedSeats >= shuttle.totalSeats) {
      throw new Error("This shuttle is currently full.");
    }
    shuttle.bookedSeats += 1;
    corridorId = shuttle.corridorId;
    tripTitle = shuttle.routeLabel;
    departureTime = shuttle.departureTime;

    const hasActivePass =
      Boolean(input.useMonthlyPass) ||
      state.passes.some(
        (p) =>
          p.holderEmail === normalizedEmail &&
          p.corridorId === corridorId &&
          p.status === "ACTIVE"
      );

    if (hasActivePass) {
      amountPaid = 0;
      paymentMethod = "MONTHLY_PASS";
    } else {
      amountPaid = shuttle.fareSingle;
    }
  }

  const booking: Booking = {
    id: `bk-${Date.now()}`,
    code,
    corridorId,
    kind: paymentMethod === "MONTHLY_PASS" ? "FEEDER_PASS" : input.kind,
    tripId: input.tripId,
    tripTitle,
    routeSummary,
    departureTime,
    passengerName: input.passengerName.trim(),
    passengerEmail: normalizedEmail,
    companyName: corp.companyName,
    corporateVerified: corp.verified,
    pickupStop: input.pickupStop,
    dropStop: input.dropStop,
    amountPaid,
    paymentMethod,
    razorpayOrderId: input.razorpayOrderId,
    razorpayPaymentId: input.razorpayPaymentId,
    co2SavedKg: input.kind === "CARPOOL" ? 1.8 : 1.4,
    status: "CONFIRMED",
    createdAt: new Date().toISOString(),
  };

  state.bookings.unshift(booking);
  await saveLocalDb(state);
  return { booking, state };
}

export async function createCarpoolRide(input: {
  corridorId: CorridorId;
  driverName: string;
  driverEmail: string;
  vehicle: string;
  origin: string;
  destinationStopId: string;
  departureTime: string;
  farePerSeat: number;
  seatsAvailable: number;
  womenOnly: boolean;
  routeNote: string;
}): Promise<{ ride: CarpoolRide; state: DatabaseState }> {
  const corp = verifyCorporateEmail(input.driverEmail);
  const sb = getSupabaseServerClient();

  if (sb) {
    const current = await getSupabaseDb();
    const stop = current.stops.find((s) => s.id === input.destinationStopId);
    const ride: CarpoolRide = {
      id: `cp-${Date.now()}`,
      corridorId: input.corridorId,
      driverName: input.driverName.trim(),
      company: corp.verified ? corp.companyName : "Community Driver",
      emailDomain: corp.domain || "gmail.com",
      verified: corp.verified,
      vehicle: input.vehicle.trim(),
      origin: input.origin.trim(),
      destinationStopId: input.destinationStopId,
      destinationName: stop ? stop.name : "IT Corridor",
      departureTime: input.departureTime,
      farePerSeat: Math.max(25, Math.min(150, input.farePerSeat)),
      platformFee: BRAND_CONFIG.pricing.carpoolPlatformFee,
      totalSeats: input.seatsAvailable,
      seatsAvailable: input.seatsAvailable,
      womenOnly: input.womenOnly,
      routeNote: input.routeNote.trim() || "Verified corridor carpool",
    };

    const { error } = await sb.from("carpools").insert({
      id: ride.id,
      corridor_id: ride.corridorId,
      driver_name: ride.driverName,
      company: ride.company,
      email_domain: ride.emailDomain,
      verified: ride.verified,
      vehicle: ride.vehicle,
      origin: ride.origin,
      destination_stop_id: ride.destinationStopId,
      destination_name: ride.destinationName,
      departure_time: ride.departureTime,
      fare_per_seat: ride.farePerSeat,
      platform_fee: ride.platformFee,
      total_seats: ride.totalSeats,
      seats_available: ride.seatsAvailable,
      women_only: ride.womenOnly,
      route_note: ride.routeNote,
    });
    if (error) throw new Error(error.message);
    return { ride, state: await getSupabaseDb() };
  }

  const state = await ensureLocalDb();
  const stop = state.stops.find((s) => s.id === input.destinationStopId);
  const ride: CarpoolRide = {
    id: `cp-${Date.now()}`,
    corridorId: input.corridorId,
    driverName: input.driverName.trim(),
    company: corp.verified ? corp.companyName : "Community Driver",
    emailDomain: corp.domain || "gmail.com",
    verified: corp.verified,
    vehicle: input.vehicle.trim(),
    origin: input.origin.trim(),
    destinationStopId: input.destinationStopId,
    destinationName: stop ? stop.name : "IT Corridor",
    departureTime: input.departureTime,
    farePerSeat: Math.max(25, Math.min(150, input.farePerSeat)),
    platformFee: BRAND_CONFIG.pricing.carpoolPlatformFee,
    totalSeats: input.seatsAvailable,
    seatsAvailable: input.seatsAvailable,
    womenOnly: input.womenOnly,
    routeNote: input.routeNote.trim() || "Verified corridor carpool",
  };

  state.carpools.unshift(ride);
  await saveLocalDb(state);
  return { ride, state };
}

export async function onboardCorporate(input: {
  companyName: string;
  domain: string;
  itPark: string;
  monthlySeatsPlan: number;
}): Promise<{ corporate: CorporateAccount; state: DatabaseState }> {
  const seats = Math.max(10, input.monthlySeatsPlan);
  const corporate: CorporateAccount = {
    id: `corp-${Date.now()}`,
    companyName: input.companyName.trim(),
    domain: input.domain.trim().toLowerCase().replace(/^@/, ""),
    itPark: input.itPark.trim(),
    activeEmployees: Math.round(seats * 0.8),
    monthlySeatsPlan: seats,
    monthlySpendInr: seats * BRAND_CONFIG.pricing.b2bSeatMonthly,
    co2SavedKgMonth: Math.round(seats * 28.5),
  };

  const sb = getSupabaseServerClient();
  if (sb) {
    const { error } = await sb.from("corporates").insert({
      id: corporate.id,
      company_name: corporate.companyName,
      domain: corporate.domain,
      it_park: corporate.itPark,
      active_employees: corporate.activeEmployees,
      monthly_seats_plan: corporate.monthlySeatsPlan,
      monthly_spend_inr: corporate.monthlySpendInr,
      co2_saved_kg_month: corporate.co2SavedKgMonth,
    });
    if (error) throw new Error(error.message);
    return { corporate, state: await getSupabaseDb() };
  }

  const state = await ensureLocalDb();
  state.corporates.unshift(corporate);
  await saveLocalDb(state);
  return { corporate, state };
}

export async function checkInBooking(codeOrId: string): Promise<{
  booking: Booking;
  state: DatabaseState;
}> {
  const normalized = codeOrId.trim().toUpperCase();
  const sb = getSupabaseServerClient();
  if (sb) {
    const { data, error } = await sb
      .from("bookings")
      .update({ status: "BOARDED" })
      .or(`code.eq.${normalized},id.eq.${codeOrId.trim()}`)
      .select("*")
      .maybeSingle();
    if (error || !data) throw new Error("Booking code not found.");
    const state = await getSupabaseDb();
    const updated = state.bookings.find((b) => b.id === data.id)!;
    return { booking: updated, state };
  }

  const state = await ensureLocalDb();
  const booking = state.bookings.find(
    (b) => b.code.toUpperCase() === normalized || b.id === codeOrId.trim()
  );
  if (!booking) throw new Error("Booking code not found.");
  booking.status = "BOARDED";
  await saveLocalDb(state);
  return { booking, state };
}

export async function resetDb(): Promise<DatabaseState> {
  const sb = getSupabaseServerClient();
  if (sb) {
    return getSupabaseDb();
  }
  const fresh = structuredClone(INITIAL_SEED);
  await saveLocalDb(fresh);
  return fresh;
}
