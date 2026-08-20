import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";

const corps = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--police-corps",
  display: "swap",
});

const titre = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--police-titre",
  display: "swap",
});

export const metadata = {
  title: "Discipline Disciple — Espace athlète",
  description: "Ce qui se mesure se gagne.",
};

export const viewport = {
  themeColor: "#0A0A0B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${corps.variable} ${titre.variable}`}>
      <body>{children}</body>
    </html>
  );
}
