import type { Metadata } from "next";
import { Barlow_Condensed, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// Two families (user 12-25): Plus Jakarta Sans = body · Barlow Condensed = headline, headings, labels, eyebrows.
// globals.css maps the older role variables (--font-shoulders, --font-aldrich, --font-mono) onto Barlow Condensed.
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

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
    <html lang="en" className={`${jakarta.variable} ${barlow.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionGate }} />
      </head>
      <body className="grain min-h-screen">{children}</body>
    </html>
  );
}
