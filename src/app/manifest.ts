import type { MetadataRoute } from "next";

/** Manifest luôn tĩnh (cần cho bản export tĩnh không có máy chủ). */
export const dynamic = "force-static";

/**
 * Manifest PWA: cho phep cai dat ung dung len home screen dien thoai
 * va chay offline (service worker).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hanzi Master — Học tiếng Trung & ôn HSK 1–4",
    short_name: "Hanzi Master",
    description:
      "Luyện giao tiếp tiếng Trung theo tình huống thực tế, ôn thi HSK 1–4 và chấm phát âm theo thanh điệu.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f7f9",
    theme_color: "#0d9279",
    lang: "vi",
    categories: ["education", "languages"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
