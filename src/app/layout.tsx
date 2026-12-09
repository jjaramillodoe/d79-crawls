import "@once-ui-system/core/css/styles.css";
import "@once-ui-system/core/css/tokens.css";
import "./globals.css";

import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { ThemeInit } from "@once-ui-system/core/components/ThemeInit";
import Providers from "@/components/Providers";
import Footer from "@/components/Footer";
import { Analytics } from "@vercel/analytics/react";
import { dataStyle, style } from "@/resources/once-ui.config";

const inter = Inter({ subsets: ["latin"] });
// Once UI reads these four font variables. Inter stays the site font.
const heading = Inter({ variable: "--font-heading", subsets: ["latin"], display: "swap" });
const body = Inter({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const label = Inter({ variable: "--font-label", subsets: ["latin"], display: "swap" });
const code = Geist_Mono({ variable: "--font-code", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Session Registration",
  description: "D79 Session Registration System",
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' }
    ]
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      // Once UI's styles.css sets smooth scrolling on <html>; this tells Next to
      // turn it off during route changes so new pages start at the top instantly.
      data-scroll-behavior="smooth"
      className={[heading.variable, body.variable, label.variable, code.variable].join(" ")}
    >
      <head>
        {/* Sets data-theme and the Once UI scheme before first paint. */}
        <ThemeInit config={style} dataStyle={dataStyle} />
      </head>
      <body className={`${inter.className} flex flex-col min-h-screen`}>
        <Analytics />
        <Providers>
          <main className="grow">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
