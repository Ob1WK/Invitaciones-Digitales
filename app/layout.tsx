import type { Metadata, Viewport } from "next";
import { Great_Vibes, Jost, Playfair_Display } from "next/font/google";
import Toaster from "@/components/ui/Toaster";
import "./globals.css";

const serif = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const sans = Jost({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const script = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-script", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "Invitaciones Digitales",
    template: "%s · Invitaciones Digitales",
  },
  description: "Creá invitaciones digitales personalizadas, recibí confirmaciones y organizá tu lista de regalos desde un solo lugar.",
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "Invitaciones Digitales",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${serif.variable} ${sans.variable} ${script.variable}`}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
