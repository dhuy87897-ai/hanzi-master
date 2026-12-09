import type { NextConfig } from "next";

/**
 * Ban build tinh (khong may chu) duoc sinh khi NEXT_OUTPUT=export.
 * - output: "export" -> xuat ra thu muc "out/" de dua len host tinh (link web).
 * - trailingSlash: true -> duong dan dang /ten/ de moi host tinh phuc vu dung.
 * - images.unoptimized -> khong can may chu xu ly anh.
 *
 * Ban mac dinh (npm run build) van chay may chu Next.js binh thuong, co API route.
 */
const isExport = process.env.NEXT_OUTPUT === "export";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // better-sqlite3 la module native: phai de Next khong dong goi vao bundle.
  serverExternalPackages: ["better-sqlite3"],
  experimental: {
    // Ghi am + phan tich cao do chay hoan toan tren client nen khong can server action lon.
    serverActions: { bodySizeLimit: "4mb" },
  },
  ...(isExport
    ? {
        output: "export",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
