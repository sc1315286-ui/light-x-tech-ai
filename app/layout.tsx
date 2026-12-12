import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LIGHT X TECH | AUTOPILOT AI",
  description: "AI Powered YouTube Automation Platform",
  applicationName: "LIGHT X TECH AUTOPILOT AI",
  keywords: [
    "YouTube Automation",
    "AI Video Generator",
    "LIGHT X TECH"
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
