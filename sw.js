/**
 * Service worker Hanzi Master - TEMPLATE (khong sua file public/sw.js truc tiep).
 *
 * File "public/sw.js" duoc SINH RA tu template nay boi "npm run build"
 * (postbuild -> scripts/generate-sw.mjs). Moi lan build se:
 *   1. Nap san toan bo file tinh ("/_next/static/**") vao cache
 *      -> app van hydrate duoc khi offline, khong loi "client-side exception";
 *   2. Doi BUILD_ID -> cache moi, cache cu bi xoa, khong dung chunk cu.
 *
 * Ban build tinh (out/) cung dung chung template nay: khi do, duong dan trong
 * SHELL co dau "/" o cuoi vi host tinh phuc vu theo dang thu muc.
 *
 * Chi nen sua file nay.
 */

const BUILD_ID = "6b05d4b08e3d";
const CACHE = "hanzi-master-" + BUILD_ID;

/** true o ban build tinh: khong co may chu, cac duong dan /api/ duoc tra ve "khong co". */
const STATIC_ONLY = true;

/** Cac trang nen co san khi offline (duoc server render san). */
const SHELL = [
  "/hanzi-master/",
  "/hanzi-master/chat/",
  "/hanzi-master/hsk/",
  "/hanzi-master/notebook/",
  "/hanzi-master/pronounce/",
  "/hanzi-master/progress/",
  "/hanzi-master/icons/icon-192.png"
];

/** File tinh duoc nap san - sinh tu .next/static. */
const PRECACHE = [
  "/hanzi-master/_next/static/2wtJLScVC_4xjAttIXsaI/_buildManifest.js",
  "/hanzi-master/_next/static/2wtJLScVC_4xjAttIXsaI/_ssgManifest.js",
  "/hanzi-master/_next/static/chunks/131-d1ceafa91b2a0566.js",
  "/hanzi-master/_next/static/chunks/197-f7c33a0114fc3db3.js",
  "/hanzi-master/_next/static/chunks/258-6d7ad562e524741f.js",
  "/hanzi-master/_next/static/chunks/442-dd76492d9fa41014.js",
  "/hanzi-master/_next/static/chunks/490-2241b8472a3fc069.js",
  "/hanzi-master/_next/static/chunks/882-b8c952c6f8eb5006.js",
  "/hanzi-master/_next/static/chunks/884-bf2770f64d1c7b4a.js",
  "/hanzi-master/_next/static/chunks/app/_not-found/page-32a68e0b50224ac0.js",
  "/hanzi-master/_next/static/chunks/app/account/page-113eb14e0f4bba5b.js",
  "/hanzi-master/_next/static/chunks/app/chat/[id]/page-195c7d9224470a3b.js",
  "/hanzi-master/_next/static/chunks/app/chat/page-c2406f8b6e2a08ed.js",
  "/hanzi-master/_next/static/chunks/app/error-9bce7fe7eb6db63a.js",
  "/hanzi-master/_next/static/chunks/app/hsk/[level]/flashcards/page-86a7ed82560619f3.js",
  "/hanzi-master/_next/static/chunks/app/hsk/[level]/page-5576c1e618e8580f.js",
  "/hanzi-master/_next/static/chunks/app/hsk/[level]/quiz/page-f05118fbeb9766c2.js",
  "/hanzi-master/_next/static/chunks/app/hsk/page-c2406f8b6e2a08ed.js",
  "/hanzi-master/_next/static/chunks/app/layout-b1c5d6ed3a95ce1f.js",
  "/hanzi-master/_next/static/chunks/app/manifest.webmanifest/route-32a68e0b50224ac0.js",
  "/hanzi-master/_next/static/chunks/app/not-found-c2406f8b6e2a08ed.js",
  "/hanzi-master/_next/static/chunks/app/notebook/page-bddcc5768d005e3b.js",
  "/hanzi-master/_next/static/chunks/app/page-c2406f8b6e2a08ed.js",
  "/hanzi-master/_next/static/chunks/app/progress/page-d7629f2b48581c4e.js",
  "/hanzi-master/_next/static/chunks/app/pronounce/page-a34570abfb763d9a.js",
  "/hanzi-master/_next/static/chunks/c7879cf7-b5ab1053c1d9a2e7.js",
  "/hanzi-master/_next/static/chunks/framework-af7cd87f78cf1f7c.js",
  "/hanzi-master/_next/static/chunks/main-05ba78b0094c5eab.js",
  "/hanzi-master/_next/static/chunks/main-app-ca5237147e84f6f3.js",
  "/hanzi-master/_next/static/chunks/pages/_app-930c2e1cfe9b86bc.js",
  "/hanzi-master/_next/static/chunks/pages/_error-2a950c2742f550d2.js",
  "/hanzi-master/_next/static/chunks/polyfills-42372ed130431b0a.js",
  "/hanzi-master/_next/static/chunks/webpack-4862a83bb8e8ae58.js",
  "/hanzi-master/_next/static/css/544520e50415ff5f.css",
  "/hanzi-master/icons/icon-192.png",
  "/hanzi-master/icons/icon-512.png",
  "/hanzi-master/icons/icon-maskable-512.png",
  "/hanzi-master/sw.js"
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

  // 0. API: TUYET DOI khong cache. Neu cache, trang se doc du lieu cu
  //    (vi du phien dang nhap cu, tien do cu) va hien ra sai.
  if (url.pathname.startsWith("/api/")) {
    if (STATIC_ONLY) {
      event.respondWith(
        new Response(JSON.stringify({ available: false }), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        }),
      );
    }
    // Ban co may chu: de request di thang ra mang, khong luu vao cache.
    return;
  }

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
          // Thu cac bien the duong dan: "/chat", "/chat/", "/".
          const candidates = [request.url, request.url + "/", new URL("/", url).href];
          for (const candidate of candidates) {
            const cached = await caches.match(candidate);
            if (cached) return cached;
          }
          return Response.error();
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
