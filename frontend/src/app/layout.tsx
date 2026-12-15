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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] text-[#0F294D] antialiased selection:bg-[#FACC15]/40 selection:text-[#0F294D]">
        {children}
      </body>
    </html>
  );
}
