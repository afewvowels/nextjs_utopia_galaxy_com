import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://utopiagalaxy.com"),
  title: { default: "Utopia*", template: "%s · Utopia*" },
  description: "A galaxy of perfect worlds, every one of them with fine print. *Terms and conditions apply.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="wordmark" aria-label="Utopia* home">
            Utopia<span className="asterisk">*</span>
          </Link>
          <nav className="site-nav" aria-label="Site">
            <Link href="/map">Map</Link>
            <Link href="/wiki">Wiki</Link>
            <Link href="/about">About</Link>
          </nav>
        </header>
        {children}
        <footer className="site-footer">
          <p>
            * Terms and conditions apply. A work in progress: nothing has aired yet. <Link href="/about">About this project</Link>
            {" · "}
            <a href="https://keithbsmith.com">Made by Keith</a>
          </p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
