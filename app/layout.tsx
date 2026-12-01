import type { Metadata } from "next";
import { Plus_Jakarta_Sans, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Belgeden Soru Çıkartma Programı V1",
  description:
    "Öğretmenler için belgeden soru çıkarma, soru bankası yönetimi ve yedekleme uygulaması.",
  openGraph: {
    title: "Belgeden Soru Çıkartma Programı V1",
    description:
      "Öğretmenler için belgeden soru çıkarma, soru bankası yönetimi ve yedekleme uygulaması.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Belgeden Soru Çıkartma Programı V1",
    description:
      "Öğretmenler için belgeden soru çıkarma, soru bankası yönetimi ve yedekleme uygulaması.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="tr"
      className={`${plusJakarta.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
