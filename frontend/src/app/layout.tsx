import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mistri Print — AI Repair-Part Scanner & 3D CAD Studio",
  description:
    "Mobile-first AI reverse engineering, calibrated dimension estimation, parametric CAD generation, and 3D printing assistant for local repair workers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F8FA] text-slate-900">{children}</body>
    </html>
  );
}
