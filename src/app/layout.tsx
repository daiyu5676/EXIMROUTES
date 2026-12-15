import type { Metadata } from "next";
import { Aldrich, Archivo, Big_Shoulders, Kode_Mono } from "next/font/google";
import "./globals.css";

// Aldrich (caps) = display + headings · Kode Mono = figures, step numbers · Archivo = body.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const aldrich = Aldrich({ variable: "--font-aldrich", subsets: ["latin"], weight: "400" });
const kodeMono = Kode_Mono({ variable: "--font-kode", subsets: ["latin"] });
// Big Shoulders = hero headline (caps, signage feel).
const bigShoulders = Big_Shoulders({ variable: "--font-shoulders", subsets: ["latin"], weight: ["700", "800"] });

export const metadata: Metadata = {
  title: { default: "Exim Routes: Global recyclable exchange", template: "%s · Exim Routes" },
  description: "Exim Routes connects paper mills with recovered-paper suppliers worldwide.",
};

// Motion gate (before paint): html[data-motion] when the visitor allows motion. Always on in dev:
// the author's Windows has animation effects off, so Chrome reports reduced motion.
const DEV = process.env.NODE_ENV === "development";
const motionGate = `(function(){try{if(${DEV}||matchMedia("(prefers-reduced-motion: no-preference)").matches){document.documentElement.dataset.motion="on"}}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${aldrich.variable} ${kodeMono.variable} ${bigShoulders.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionGate }} />
      </head>
      <body className="grain min-h-screen">{children}</body>
    </html>
  );
}
