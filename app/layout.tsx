import type { Metadata } from "next";
import { Literata } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const body = Literata({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Commonplace Book",
  description:
    "A personal ledger for quotes from books you've read and the thoughts they inspire.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${body.variable} h-full`}>
      <body className="min-h-full antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
