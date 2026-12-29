import type { Metadata, Viewport } from "next";
import { Inter, Syne } from "next/font/google";

import { InstallPrompt } from "@/components/pwa/install-prompt";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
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
  applicationName: "SkillSwap",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SkillSwap",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-icon.png", type: "image/png" },
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f1f4" },
    { media: "(prefers-color-scheme: dark)", color: "#120c12" },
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
        <ServiceWorkerRegister />
        <InstallPrompt />
      </body>
    </html>
  );
}
