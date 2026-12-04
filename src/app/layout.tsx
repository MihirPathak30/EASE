import type { Metadata } from "next";
import { BRAND_CONFIG } from "@/config/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
  description:
    "EASE: Metro-synced last-mile shuttles & verified corporate carpooling for Pune IT corridors.",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
