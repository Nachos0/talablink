import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: { default: "TalabLink | رابط طلب", template: "%s | TalabLink" },
  description: "Your catalog, cart, and WhatsApp orders in one simple link.",
  applicationName: "TalabLink",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/talablink-icon.svg", apple: "/pwa-icon?size=180" },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "رابط طلب",
  },
};

export const viewport: Viewport = {
  themeColor: "#168348",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-[100dvh] antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
