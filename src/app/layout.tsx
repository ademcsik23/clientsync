import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import AccountBar from "./AccountBar";

// Barlow Condensed for headings and timestamps (scoreboard feel), Barlow for reading
const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "ClientSync",
  description: "Form-check videos with feedback pinned to the exact moment",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: browser extensions like Grammarly add attributes to <html>/<body>
    // before React loads, which isn't a real mismatch in our code
    <html lang="en" className={`${body.variable} ${display.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <AccountBar />
        {children}
      </body>
    </html>
  );
}
