import type { Metadata, Viewport } from "next";

import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { ServiceWorkerRegistrar } from "@/components/layout/ServiceWorkerRegistrar";

export const metadata: Metadata = {
  title: "Hanzi Master — Học tiếng Trung giao tiếp & ôn thi HSK 1–4",
  description:
    "Luyện giao tiếp tiếng Trung theo tình huống thực tế, ôn thi HSK 1–4 với flashcard lặp lại ngắt quãng, và chấm phát âm theo thanh điệu theo thời gian thực.",
  applicationName: "Hanzi Master",
  appleWebApp: {
    capable: true,
    title: "Hanzi Master",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d9279",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="app-bg antialiased">
        <AppShell>{children}</AppShell>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
