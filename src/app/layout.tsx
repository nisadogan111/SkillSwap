import type { Metadata, Viewport } from "next";
import { Inter, Syne } from "next/font/google";

import { ToastProvider } from "@/components/ui/toast";
import { AtmosphereBackground } from "@/components/y2k/atmosphere-background";
import { getSiteUrl } from "@/lib/site-url";

import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin", "latin-ext"],
  variable: "--font-syne",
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#06060b" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem("theme");var light=t==="light";document.documentElement.classList.toggle("light",light);document.documentElement.classList.toggle("dark",!light);}catch(e){document.documentElement.classList.add("dark");document.documentElement.classList.remove("light");}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${inter.variable} ${syne.variable} min-h-screen overflow-x-hidden font-sans text-foreground antialiased`}
      >
        <AtmosphereBackground />
        <div className="relative z-10">
          <ToastProvider>{children}</ToastProvider>
        </div>
      </body>
    </html>
  );
}
