import type { Metadata } from "next";
import { Archivo, Space_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TabBar from "@/components/TabBar";
import { publicEnv } from "@/lib/env";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  weight: "variable",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const description = "Pause muna bago sumakay. Look up a plate number before you ride.";

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv().siteUrl),
  title: "AyWait PH",
  description,
  // Shared links look the same for every page, so a chat preview never names a plate or a count.
  // The image is opengraph-image.png next to this file.
  openGraph: { type: "website", siteName: "AyWait PH", title: "AyWait PH", description, locale: "en_PH" },
  twitter: { card: "summary_large_image", title: "AyWait PH", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${spaceMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Header />
        <main className="mx-auto w-full max-w-[480px] flex-1 px-4 py-6">{children}</main>
        <Footer />
        <TabBar />
      </body>
    </html>
  );
}
