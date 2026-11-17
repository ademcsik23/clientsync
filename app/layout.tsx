import type { Metadata } from "next";
import "./globals.css";
import AccountBar from "./AccountBar";

export const metadata: Metadata = {
  title: "ClientSync — Video Feedback",
  description: "Timestamped feedback notes on a client check-in video",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AccountBar />
        {children}
      </body>
    </html>
  );
}
