import type { Metadata } from "next";
import "@fontsource/turret-road/500.css";
import "@fontsource/turret-road/700.css";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";

export const metadata: Metadata = {
  title: "Hálózatok – Diploma munka prototípus",
  description:
    "A hálózat nem magától van ott. Valaki eldönti, mi számít csomópontnak és mi kapcsolódik össze.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu">
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
