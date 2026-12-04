/**
 * Central Brand & Corridor Configuration for EASE
 */
export const BRAND_CONFIG = {
  name: "EASE",
  shortCode: "EA",
  tagline: "Ramwadi Metro ↔ Kharadi IT Corridor",
  city: "Pune",
  corridorName: "Line 2 (Aqua) • Ramwadi – Kharadi",
  supportPhone: "+91 20 0000 0000",
  currency: "₹",
  pricing: {
    feederSingleRide: 49,
    feederMonthlyPass: 1499,
    carpoolPlatformFee: 12,
    b2bSeatMonthly: 249,
  },
  verifiedCorporateDomains: [
    "tcs.com",
    "infosys.com",
    "persistent.com",
    "barclays.com",
    "citibank.com",
    "credit-suisse.com",
    "zs.com",
    "synechron.com",
    "eaton.com",
    "capgemini.com",
    "pubmatic.com",
  ],
} as const;
