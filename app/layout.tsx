import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Discord RP Bot Manager",
  description: "A premium dashboard to manage AI-driven Discord Roleplay bots.",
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
