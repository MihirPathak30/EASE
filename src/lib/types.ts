export type CorridorId = "kharadi-ramwadi" | "hinjewadi-line3";
export type Direction = "TO_IT_PARK" | "TO_METRO";

export type BrandSettings = {
  name: string;
  shortCode: string;
  tagline: string;
};

export type CorridorInfo = {
  id: CorridorId;
  label: string;
  lineBadge: string;
  metroInterchange: string;
  summary: string;
};

export type CorridorStop = {
  id: string;
  corridorId: CorridorId;
  name: string;
  shortName: string;
  zone: "METRO" | "TRANSIT" | "IT_PARK";
  kmFromOrigin: number;
  etaMinsFromOrigin: number;
};

export type ShuttleTrip = {
  id: string;
  corridorId: CorridorId;
  routeLabel: string;
  direction: Direction;
  metroSyncTag: string;
  departureTime: string;
  etaArrival: string;
  vehicleType: string;
  plateNumber: string;
  driverName: string;
  originStopId: string;
  destinationStopId: string;
  stops: string[];
  totalSeats: number;
  bookedSeats: number;
  fareSingle: number;
  status: "ON_TIME" | "BOARDING" | "IN_TRANSIT";
  currentStopIndex: number;
};

export type CarpoolRide = {
  id: string;
  corridorId: CorridorId;
  driverName: string;
  company: string;
  emailDomain: string;
  verified: boolean;
  vehicle: string;
  origin: string;
  destinationStopId: string;
  destinationName: string;
  departureTime: string;
  farePerSeat: number;
  platformFee: number;
  totalSeats: number;
  seatsAvailable: number;
  womenOnly: boolean;
  routeNote: string;
};

export type BookingStatus = "CONFIRMED" | "BOARDED";
export type BookingKind = "FEEDER_SINGLE" | "FEEDER_PASS" | "CARPOOL";

export type Booking = {
  id: string;
  code: string;
  corridorId: CorridorId;
  kind: BookingKind;
  tripId: string;
  tripTitle: string;
  routeSummary: string;
  departureTime: string;
  passengerName: string;
  passengerEmail: string;
  companyName: string;
  corporateVerified: boolean;
  pickupStop: string;
  dropStop: string;
  amountPaid: number;
  paymentMethod: "UPI_INTENT" | "MONTHLY_PASS" | "CORP_SUBSIDY" | "RAZORPAY";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  co2SavedKg: number;
  status: BookingStatus;
  createdAt: string;
};

export type MonthlyPass = {
  id: string;
  code: string;
  corridorId: CorridorId;
  holderName: string;
  holderEmail: string;
  companyName: string;
  priceInr: number;
  validUntil: string;
  status: "ACTIVE";
  createdAt: string;
};

export type CorporateAccount = {
  id: string;
  companyName: string;
  domain: string;
  itPark: string;
  activeEmployees: number;
  monthlySeatsPlan: number;
  monthlySpendInr: number;
  co2SavedKgMonth: number;
};

export type DatabaseState = {
  brand: BrandSettings;
  corridors: CorridorInfo[];
  stops: CorridorStop[];
  shuttles: ShuttleTrip[];
  carpools: CarpoolRide[];
  bookings: Booking[];
  passes: MonthlyPass[];
  corporates: CorporateAccount[];
};
