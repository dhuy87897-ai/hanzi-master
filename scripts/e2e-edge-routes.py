#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Kiem tra cac truong hop bien: route sai, tim kiem rong, 404, du lieu thieu.

Chay: BASE_URL=http://127.0.0.1:3170 python3 scripts/e2e-edge-routes.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3170")

BAD_ROUTES = [
    "/hsk/5",
    "/hsk/0",
    "/hsk/abc",
    "/hsk/99/quiz",
    "/chat/khong-ton-tai",
    "/khong-co-trang-nay",
    "/hsk/1/flashcards/x",
]

SEARCH_CASES = [
    ("tieng viet co dau", "hoc"),
    ("tieng viet khong dau", "hoc"),
    ("pinyin co dau", "nǐ"),
    ("pinyin khong dau", "ni"),
    ("tieng trung", "学习"),
    ("tieng trung co khoang trang", " 你好 "),
    ("ky tu dac biet", ".*"),
    ("chuoi rat dai", "a" * 300),
    ("so", "1"),
    ("empty-ish", "   "),
]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        print("=== 1. ROUTE KHONG HOP LE ===")
        for path in BAD_ROUTES:
            try:
                resp = await page.goto(BASE + path, wait_until="networkidle")
                await page.wait_for_timeout(300)
                body = (await page.inner_text("body")).strip()
                status = resp.status if resp else "?"
                ok = status in (404, 410) or "404" in body or "khong" in body.lower()
                print(f"  {path} -> HTTP {status}, noi dung {len(body)} ky tu, {'OK' if ok else 'CANH BAC'}")
                if not ok:
                    errors.append(f"{path}: khong tra 404 ma HTTP {status}")
            except Exception as e:
                errors.append(f"{path}: loi {e}")
                print(f"  {path} -> LOI {e}")

        print("")
        print("=== 2. TIM KIEM tren /hsk/1 ===")
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(400)
        for label, query in SEARCH_CASES:
            box = await page.query_selector("input[type='search'], input[type='text'], input:not([type])")
            if not box:
                errors.append("khong tim thay o tim kiem tren /hsk/1")
                print("  KHONG TIM THAY O TIM KIEM")
                break
            await box.fill("")
            await box.fill(query)
            await page.wait_for_timeout(350)
            count_text = (await page.inner_text("body"))
            n = await page.evaluate("""() => {
                const el = document.querySelector("[data-testid='word-filter-count']");
                return el ? el.textContent.trim() : null;
            }""");
            has_result = n is not None
            print(f"  [{label}] -> {n if n else '(khong doc duoc so)'}")
            if not has_result:
                errors.append(f"tim kiem [{label}] khong hien thi ket qua")

        print("")
        print("=== 3. TRANG RONG KHONG BI LOI ===")
        for path in ["/", "/hsk", "/notebook", "/progress", "/pronounce", "/chat"]:
            await page.goto(BASE + path, wait_until="networkidle")
            await page.wait_for_timeout(300)
            body = (await page.inner_text("body")).strip()
            if len(body) < 40:
                errors.append(f"{path}: trang qua trong ({len(body)} ky tu)")
            print(f"  {path}: {len(body)} ky tu")

        print("")
        print("=== TONG HOP ===")
        if errors:
            print("LOI (%d):" % len(errors))
            for e in errors:
                print(" -", e)
        else:
            print("KHONG CO LOI")
        await browser.close()


asyncio.run(main())
