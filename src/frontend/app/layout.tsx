import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "ai-agent",
  description: "Self AI Agent system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-base">
      <body className="bg-base text-[#e5e2e1] antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
