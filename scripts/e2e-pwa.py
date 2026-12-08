# -*- coding: utf-8 -*-
"""
Kiem thu PWA: manifest hop le + service worker dang ky + shell duoc cache.

Chay: BASE_URL=http://127.0.0.1:3124 python3 scripts/e2e-pwa.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3124")


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        # 1. Manifest
        await page.goto(BASE + "/", wait_until="networkidle")
        manifest = await page.evaluate("""async () => {
            const link = document.querySelector('link[rel="manifest"]');
            if (!link) return null;
            const res = await fetch(link.href);
            return await res.json();
        }""")
        print("MANIFEST_NAME:", manifest.get("name") if manifest else None)
        print("MANIFEST_DISPLAY:", manifest.get("display") if manifest else None)
        print("MANIFEST_ICONS:", len(manifest.get("icons", [])) if manifest else 0)

        # 2. Service worker da dang ky?
        await page.wait_for_timeout(2500)
        sw = await page.evaluate("""async () => {
            if (!("serviceWorker" in navigator)) return { supported: false };
            const regs = await navigator.serviceWorker.getRegistrations();
            return {
                supported: true,
                count: regs.length,
                scope: regs[0] ? regs[0].scope : null,
                state: regs[0] ? (regs[0].active ? "active" : "installing") : null,
            };
        }""")
        print("SERVICE_WORKER:", json.dumps(sw, ensure_ascii=False))

        # 3. Shell da duoc cache?
        cached = await page.evaluate("""async () => {
            if (!("caches" in window)) return null;
            const keys = await caches.keys();
            const out = {};
            for (const k of keys) {
                const c = await caches.open(k);
                out[k] = (await c.keys()).length;
            }
            return out;
        }""")
        print("CACHE:", json.dumps(cached, ensure_ascii=False))

        # 4. Tai manifest.webmanifest truc tiep
        resp = await page.request.get(BASE + "/manifest.webmanifest")
        print("MANIFEST_HTTP:", resp.status)

        # 5. Cache co dung ten phien moi + tai nguyen tinh duoc lam moi nen (SWR)
        keys = await page.evaluate("""async () => (await caches.keys())""")
        print("CACHE_KEYS:", json.dumps(keys, ensure_ascii=False))
        # Ten cache gom build id: "hanzi-master-<build>" - moi ban build mot cache rieng.
        print("CACHE_VERSION_OK:", any(k.startswith("hanzi-master-") for k in keys))

        # 5b. Da nap san file tinh cua tat ca route (de app hydrate duoc khi offline)?
        precache = await page.evaluate("""async () => {
            const keys = await caches.keys();
            const urls = [];
            for (const k of keys) {
                const c = await caches.open(k);
                for (const r of await c.keys()) urls.push(r.url);
            }
            return {
                total: urls.length,
                static: urls.filter(u => u.includes('/_next/static/')).length,
                chatChunk: urls.some(u => u.includes('/chunks/app/chat/page-')),
                hskChunk: urls.some(u => u.includes('/chunks/app/hsk/')),
                // Ban may chu dung duong dan "/chat", ban build tinh dung "/chat/" - chap ca hai.
                shell: ['/', '/chat', '/hsk', '/notebook', '/pronounce', '/progress']
                    .every(p => urls.some(u => u.endsWith(p) || u.endsWith(p + '/') || u.includes(p + '?'))),
            };
        }""")
        print("PRECACHE:", json.dumps(precache, ensure_ascii=False))

        static_reqs = []
        page.on("request", lambda r: static_reqs.append(r.url) if "/_next/static/" in r.url else None)
        await page.reload(wait_until="networkidle")
        await page.wait_for_timeout(1500)
        print("STATIC_REVALIDATED:", len(static_reqs) > 0, "| requests:", len(static_reqs))

        print("ERRORS:", json.dumps(errors[:5], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
