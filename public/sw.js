/**
 * Service worker Hanzi Master - TEMPLATE (khong sua file public/sw.js truc tiep).
 *
 * File "public/sw.js" duoc SINH RA tu template nay boi "npm run build"
 * (postbuild -> scripts/generate-sw.mjs). Moi lan build se:
 *   1. Nap san toan bo file tinh ("/_next/static/**") vao cache
 *      -> app van hydrate duoc khi offline, khong loi "client-side exception";
 *   2. Doi BUILD_ID -> cache moi, cache cu bi xoa, khong dung chunk cu.
 *
 * Chi nen sua file nay.
 */

const BUILD_ID = "84aa481dfde1";
const CACHE = "hanzi-master-" + BUILD_ID;

/** Cac trang nen co san khi offline (duoc server render san). */
const SHELL = [
  "/",
  "/chat",
  "/hsk",
  "/notebook",
  "/pronounce",
  "/progress",
  "/icons/icon-192.png",
];

/** File tinh duoc nap san - sinh tu .next/static. */
const PRECACHE = [
  "/_next/static/chunks/255-73938ce8a8eac1ad.js",
  "/_next/static/chunks/425-0d0ca5d5ffddbacb.js",
  "/_next/static/chunks/4bd1b696-c023c6e3521b1417.js",
  "/_next/static/chunks/619-ba102abea3e3d0e4.js",
  "/_next/static/chunks/716-52a95f648059de8d.js",
  "/_next/static/chunks/770-cd4e5a91ea6a26bd.js",
  "/_next/static/chunks/830-3c05510bf0a3fa44.js",
  "/_next/static/chunks/app/_not-found/page-bffaec62bf59985d.js",
  "/_next/static/chunks/app/api/pronounce/route-bffaec62bf59985d.js",
  "/_next/static/chunks/app/api/roleplay/route-bffaec62bf59985d.js",
  "/_next/static/chunks/app/api/transcribe/route-bffaec62bf59985d.js",
  "/_next/static/chunks/app/api/tts/route-bffaec62bf59985d.js",
  "/_next/static/chunks/app/chat/[id]/page-14bca67765e790d2.js",
  "/_next/static/chunks/app/chat/page-1b9f0104987ed91d.js",
  "/_next/static/chunks/app/error-d5c57b6670a980c5.js",
  "/_next/static/chunks/app/hsk/[level]/flashcards/page-df0023754c997f88.js",
  "/_next/static/chunks/app/hsk/[level]/page-f49b967b7d6f7210.js",
  "/_next/static/chunks/app/hsk/[level]/quiz/page-9dc90343e4a22993.js",
  "/_next/static/chunks/app/hsk/page-1b9f0104987ed91d.js",
  "/_next/static/chunks/app/layout-4ff6e388cb7449d0.js",
  "/_next/static/chunks/app/manifest.webmanifest/route-bffaec62bf59985d.js",
  "/_next/static/chunks/app/not-found-1b9f0104987ed91d.js",
  "/_next/static/chunks/app/notebook/page-c4dc4d656f4b63f9.js",
  "/_next/static/chunks/app/page-1b9f0104987ed91d.js",
  "/_next/static/chunks/app/progress/page-8c51361f1c363b75.js",
  "/_next/static/chunks/app/pronounce/page-902ecbc1c0d3e0c8.js",
  "/_next/static/chunks/framework-292291387d6b2e39.js",
  "/_next/static/chunks/main-82749457c6ba96e0.js",
  "/_next/static/chunks/main-app-3bfa4ad2bbf2c7f4.js",
  "/_next/static/chunks/pages/_app-7d307437aca18ad4.js",
  "/_next/static/chunks/pages/_error-cb2a52f75f2162e2.js",
  "/_next/static/chunks/polyfills-42372ed130431b0a.js",
  "/_next/static/chunks/webpack-2eb758dea75faf50.js",
  "/_next/static/css/fb992105abac80b4.css",
  "/_next/static/yDeC-b7uoGOP1JPxM4eS1/_buildManifest.js",
  "/_next/static/yDeC-b7uoGOP1JPxM4eS1/_ssgManifest.js",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        [...SHELL, ...PRECACHE].map((url) =>
          cache.add(url).catch(() => undefined),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Dieu huong (mo trang): network-first, fallback ve cache, cuoi cung ve shell "/".
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          const copy = response.clone();
          const cache = await caches.open(CACHE);
          cache.put(request, copy);
          return response;
        } catch (err) {
          const cached = await caches.match(request);
          if (cached) return cached;
          const shell = await caches.match("/");
          return shell || Response.error();
        }
      })(),
    );
    return;
  }

  // 2. RSC payload (dieu huong client-side cua Next.js): network-first, fallback cache.
  if (url.searchParams.has("_rsc")) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const copy = response.clone();
            const cache = await caches.open(CACHE);
            cache.put(request, copy);
          }
          return response;
        } catch (err) {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response("", { status: 504, statusText: "Offline" });
        }
      })(),
    );
    return;
  }

  // 3. Tai nguyen tinh (js/css/hinh anh): stale-while-revalidate.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })(),
  );
});
