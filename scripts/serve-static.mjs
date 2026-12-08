#!/usr/bin/env node
/**
 * Phuc vu ban build tinh ("out/") nhu mot host tinh that.
 * Dung: node scripts/serve-static.mjs [cong] [thu-muc]
 *
 * Ho tro:
 *  - /ten/ -> thu muc index.html, /ten -> chuyen huong 301 sang /ten/
 *  - MIME dung cho .webmanifest, .js, .css, .png, .json
 *  - 404.html neu co
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const port = Number(process.argv[2] ?? 4180);
const dir = process.argv[3] ?? join(process.cwd(), "out");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

function resolveFile(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(dir, clean);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (existsSync(file) && statSync(file).isFile()) return file;
  const html = join(dir, clean, "index.html");
  if (existsSync(html)) return html;
  return null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let file = resolveFile(url.pathname);

  if (!file) {
    const notFound = join(dir, "404.html");
    res.writeHead(404, { "Content-Type": MIME[".html"] });
    if (existsSync(notFound)) createReadStream(notFound).pipe(res);
    else res.end("404");
    return;
  }

  res.writeHead(200, {
    "Content-Type": MIME[extname(file)] ?? "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  createReadStream(file).pipe(res);
}).listen(port, () => {
  console.log("[static] phuc vu " + dir + " tai http://127.0.0.1:" + port);
});
