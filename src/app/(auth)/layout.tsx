import { AuthSatinPanel } from "@/components/auth/auth-satin-panel";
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
          <div className="grid w-full max-w-4xl items-center gap-6 lg:grid-cols-[0.92fr_1.08fr]">
            <AuthSatinPanel />
            <div className="flex w-full justify-center">{children}</div>
          </div>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
