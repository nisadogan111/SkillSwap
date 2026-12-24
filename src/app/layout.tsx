import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { ToastProvider } from "@/components/ui/toast";
import { getSiteUrl } from "@/lib/site-url";

import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "SkillSwap",
    template: "%s | SkillSwap",
  },
  description:
    "Bildiğin beceriyi paylaş, öğrenmek istediğini takas et. SkillSwap, insanların becerilerini birbiriyle takas ettiği bir platformdur.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f9f7f3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body
        className={`${geistSans.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
