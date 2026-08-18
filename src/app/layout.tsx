import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "THA Venues — Community & Sporting Facility Booking",
    template: "%s · THA Venues",
  },
  description:
    "Book community and sporting facilities across Tobago — halls, grounds, courts and complexes managed by the Tobago House of Assembly.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>THA Venues — a Tobago House of Assembly digitisation pilot.</p>
            <p className="tnum">
              Rates in Trinidad &amp; Tobago dollars (TTD)
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
