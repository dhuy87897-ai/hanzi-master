#!/usr/bin/env node
/**
 * Sinh ban build TINH (khong may chu) trong thu muc "out/".
 *
 * Vi sao can script rieng:
 *  - Ban tinh khong co API route (/api/tts, /api/roleplay...) nen file app/api
 *    duoc loai khoi ban sao chep truoc khi build.
 *  - App van hoat dong day du tren trinh duyet: Web Speech API + Web Audio API
 *    thay the hoan toan cho phan may chu (TTS/ASR/AI roleplay).
 *
 * Dung: node scripts/build-static.mjs
 */
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const tmp = join(root, ".static-build");
const out = join(root, "out");

const COPY = [
  "src",
  "public",
  "scripts",
  "package.json",
  "tsconfig.json",
  "next.config.ts",
  "tailwind.config.ts",
  "postcss.config.mjs",
  "eslint.config.mjs",
  "next-env.d.ts",
  "vitest.config.ts",
];

console.log("[static] chuan bi ban sao chep…");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

for (const item of COPY) {
  const from = join(root, item);
  if (!existsSync(from)) continue;
  cpSync(from, join(tmp, item), { recursive: true });
}

// Bo API route: ban tinh khong co may chu.
rmSync(join(tmp, "src", "app", "api"), { recursive: true, force: true });

// Dung chung node_modules de khong phai cai lai.
symlinkSync(join(root, "node_modules"), join(tmp, "node_modules"), "dir");

console.log("[static] dang build (Next.js export)…");
const res = spawnSync("npx", ["next", "build"], {
  cwd: tmp,
  stdio: "inherit",
  env: { ...process.env, NEXT_OUTPUT: "export", NEXT_PUBLIC_STATIC_ONLY: "1" },
});

if (res.status !== 0) {
  rmSync(tmp, { recursive: true, force: true });
  console.error("[static] build that bai");
  process.exit(res.status ?? 1);
}

// Sinh lai service worker cho ban tinh (duong dan co dau "/" o cuoi),
// roi moi chep vao out/ (next build da copy public/ truoc khi postbuild chay).
const sw = spawnSync("node", [join(tmp, "scripts", "generate-sw.mjs")], {
  cwd: tmp,
  stdio: "inherit",
  env: { ...process.env, NEXT_OUTPUT: "export" },
});
if (sw.status !== 0) {
  console.error("[static] khong sinh duoc service worker");
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
cpSync(join(tmp, "out"), out, { recursive: true });
cpSync(join(tmp, "public", "sw.js"), join(out, "sw.js"), { force: true });
rmSync(tmp, { recursive: true, force: true });

console.log("[static] xong — ket qua nam trong out/");
