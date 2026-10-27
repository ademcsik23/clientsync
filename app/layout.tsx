import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClientSync — Video Feedback",
  description: "Timestamped feedback notes on a client check-in video",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
