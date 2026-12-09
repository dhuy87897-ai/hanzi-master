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

const BUILD_ID = "__BUILD_ID__";
const CACHE = "hanzi-master-" + BUILD_ID;

/** true o ban build tinh: khong co may chu, cac duong dan /api/ duoc tra ve "khong co". */
const STATIC_ONLY = __STATIC_ONLY__;

/** Cac trang nen co san khi offline (duoc server render san). */
const SHELL = __SHELL__;

/** File tinh duoc nap san - sinh tu .next/static. */
const PRECACHE = __PRECACHE__;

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
