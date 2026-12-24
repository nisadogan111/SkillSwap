import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="page-shell pb-0">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center py-10">
          {children}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
