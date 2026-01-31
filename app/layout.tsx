import type { Metadata, Viewport } from "next";
import { Newsreader, IBM_Plex_Sans, IBM_Plex_Mono, Caveat } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Specter — Private by design. Invisible by default.",
  description: "Next-generation privacy suite for Solana creators and traders. Break the link between your identity and your actions.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/specter-white.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/specter-white.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "Specter — Private by design. Invisible by default.",
    description: "Next-generation privacy suite for Solana creators and traders. Break the link between your identity and your actions.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Specter — Private by design. Invisible by default.",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Specter — Private by design. Invisible by default.",
    description: "Next-generation privacy suite for Solana creators and traders. Break the link between your identity and your actions.",
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Specter",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} ${caveat.variable}`}
    >
      <body className="font-sans antialiased bg-paper text-ink min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
