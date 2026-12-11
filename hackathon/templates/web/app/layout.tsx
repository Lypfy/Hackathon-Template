import type { Metadata } from "next";
import SiteNav from "@/components/layout/site-nav";
import "./globals.css";

export const metadata: Metadata = { title: "Hackathon Starter", description: "Web + AI demo" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="vi"><body><main className="mx-auto max-w-3xl p-6">
    <SiteNav />
    {children}
  </main></body></html>;
}
