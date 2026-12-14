import "./globals.css";
import Link from "next/link";
import { Zap, ArrowUpRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import { AuthProvider } from "@/components/AuthProvider";
import { GameProvider } from "@/components/GameProvider";
import localFont from "next/font/local";
import type { Metadata, Viewport } from "next";
const racing = localFont({
  src: "../public/fonts/barlow-condensed-extrabold-italic.ttf",
  variable: "--font-display",
  display: "swap",
  weight: "800",
  style: "italic",
});
export const metadata: Metadata = {
  metadataBase: new URL("https://rare-rides.vercel.app"),
  title: {
    default: "Rare Rides — The world is your garage.",
    template: "%s | Rare Rides",
  },
  description:
    "The real-world car-hunting game. Spot rare cars, collect unique rides, earn XP, and build a garage worth bragging about.",
  applicationName: "Rare Rides",
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "Rare Rides — The world is your garage.",
    description:
      "Spot rare cars. Collect legendary rides. Rule the leaderboard.",
    images: [
      {
        url: "/images/hero-car.jpg",
        width: 1800,
        height: 1200,
        alt: "Lamborghini on an open road",
      },
    ],
  },
};
export const viewport: Viewport = {
  themeColor: "#0b0e0d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={racing.variable}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <AuthProvider>
          <GameProvider>
            <Navbar />
            <main id="main-content">{children}</main>
            <footer className="site-footer shell">
              <div>
                <Link href="/" className="footer-brand">
                  <Zap size={18} fill="currentColor" />
                  RARE RIDES
                </Link>
                <p>The best collections start with a little curiosity.</p>
              </div>
              <div className="footer-links">
                <Link href="/hunt">
                  Go hunting
                  <ArrowUpRight size={14} />
                </Link>
                <Link href="/leaderboard">Leaderboard</Link>
                <span>AI rarity estimates. Real-world discoveries.</span>
              </div>
              <p className="footer-disclaimer">
                Independent car-spotting game. No affiliation with vehicle
                manufacturers. Capture safely and respect private property.
              </p>
            </footer>
          </GameProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
