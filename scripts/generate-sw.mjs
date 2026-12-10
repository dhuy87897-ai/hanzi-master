#!/usr/bin/env node
/**
 * Sinh "public/sw.js" tu "scripts/sw-template.js".
 *
 * Chay sau moi lan build (npm run build -> postbuild). Viec nay:
 *   - Nap san danh sach file tinh cua ban build vao cache (offline hoat dong);
 *   - Gan BUILD_ID theo noi dung, nen moi ban build deu co service worker moi
 *     va cache cu bi xoa (khong dung chunk cu).
 *
 * Ban build tinh (out/) goi script nay rieng de sinh lai sw.js cho phu hop
 * duong dan co dau "/" o cuoi.
 *
 * Chay thu cong: node scripts/generate-sw.mjs
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const staticDir = join(root, ".next", "static");
const publicDir = join(root, "public");
const templatePath = join(root, "scripts", "sw-template.js");
const outputPath = join(publicDir, "sw.js");

/** Ban build tinh: duong dan dang thu muc ("/chat/") cho moi host tinh. */
const isExport = process.env.NEXT_OUTPUT === "export";

/** Tien to duong dan khi app phuc vu o duong dan con (vd GitHub Pages). */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Duyet tat ca file trong thu muc (bo qua file an). */
function walk(dir) {
  if (!statSync(dir, { throwIfNoEntry: false })) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".")) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const assets = [];

if (statSync(staticDir, { throwIfNoEntry: false })) {
  for (const file of walk(staticDir)) {
    assets.push(base + "/_next/static/" + relative(staticDir, file).split(sep).join("/"));
  }
}

// File tinh trong public (icon, manifest...) - bo qua sw.js de tranh tu tham chieu
for (const file of walk(publicDir)) {
  const rel = base + "/" + relative(publicDir, file).split(sep).join("/");
  if (rel === "/sw.js") continue;
  assets.push(rel);
}

assets.sort();
const buildId = createHash("sha256").update(assets.join("\n")).digest("hex").slice(0, 12);

const shellPaths = ["/chat", "/hsk", "/notebook", "/pronounce", "/progress"];
const shell = [
  base + "/",
  ...shellPaths.map((p) => base + (isExport ? p + "/" : p)),
  base + "/icons/icon-192.png",
];

const template = readFileSync(templatePath, "utf8");
const output = template
  .replace("__BUILD_ID__", buildId)
  .replace("__STATIC_ONLY__", isExport ? "true" : "false")
  .replace("__SHELL__", JSON.stringify(shell, null, 2))
  .replace("__PRECACHE__", JSON.stringify(assets, null, 2));

writeFileSync(outputPath, output, "utf8");

const bytes = Buffer.byteLength(output, "utf8");
console.log(
  "[sw] da sinh public/sw.js — build " + buildId + ", " + assets.length + " file tinh (" + Math.round(bytes / 1024) + " KB)" + (isExport ? ", che do build tinh" : "") + ")",
);
