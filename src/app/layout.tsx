import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Great_Vibes,
  Moul,
  Roboto_Serif,
  UnifrakturMaguntia,
} from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Heavy serif for the Wanted poster, drawn on the canvas.
const posterSerif = Roboto_Serif({
  variable: "--font-poster",
  subsets: ["latin"],
});

// Newspaper frame: Khmer masthead, old-English "Times" and a script headline.
const khmer = Moul({
  variable: "--font-khmer",
  weight: "400",
  subsets: ["khmer"],
});

const blackletter = UnifrakturMaguntia({
  variable: "--font-blackletter",
  weight: "400",
  subsets: ["latin"],
});

const script = Great_Vibes({
  variable: "--font-script",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "photo booth — snap, frame & share",
  description:
    "Snap 3-cut strips and 6-cut grids, add frames and filters, and shoot together with a friend.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${posterSerif.variable} ${khmer.variable} ${blackletter.variable} ${script.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#09080d]">{children}</body>
    </html>
  );
}
