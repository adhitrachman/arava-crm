import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARAVA CRM — Event Quotation & Project System",
  description: "Sistem CRM & Estimate Event Quotation PT. ARAVA / PT Kreasi Momentum Indonesia",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
