import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hálózatok – Diploma munka prototípus",
  description: "Diploma munka prototípus",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu">
      <body>{children}</body>
    </html>
  );
}
