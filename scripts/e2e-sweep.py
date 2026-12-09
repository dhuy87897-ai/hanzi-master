# -*- coding: utf-8 -*-
"""
Quet toan dien: mo moi trang, thuoc hanh tuong tac, bat loi console / loi mang.

Chay: BASE_URL=http://127.0.0.1:3150 python3 scripts/e2e-sweep.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3150")

PAGES = [
    ("trang chu", "/"),
    ("danh sach kich ban", "/chat"),
    ("khung chat", "/chat/sc-hotel-h2"),
    ("danh sach HSK", "/hsk"),
    ("duyet tu HSK1", "/hsk/1"),
    ("flashcard HSK1", "/hsk/1/flashcards"),
    ("quiz HSK1", "/hsk/1/quiz"),
    ("so tu vung", "/notebook"),
    ("phong lab", "/pronounce"),
    ("tien do", "/progress"),
    ("tai khoan", "/account"),
]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(10000)

        console_errors = []
        page_errors = []
        bad_responses = []

        def on_console(m):
            if m.type == "error":
                console_errors.append(m.text)

        def on_response(resp):
            if resp.status >= 400 and "/api/" not in resp.url:
                bad_responses.append(f"{resp.status} {resp.url}")

        page.on("console", on_console)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("response", on_response)
        for name, path in PAGES:
            before_c = len(console_errors)
            before_p = len(page_errors)
            before_r = len(bad_responses)
            try:
                await page.goto(BASE + path, wait_until="networkidle")
                await page.wait_for_timeout(700)
                text = await page.inner_text("body")
                status = "OK" if len(text.strip()) > 40 else "RONG"
            except Exception as e:
                status = "LOI: " + str(e)[:120]
            print(f"[{name}] {path} -> {status}")
            if len(console_errors) > before_c:
                print("   CONSOLE:", json.dumps(console_errors[before_c:before_c + 3], ensure_ascii=False))
            if len(page_errors) > before_p:
                print("   PAGEERROR:", json.dumps(page_errors[before_p:before_p + 3], ensure_ascii=False))
            if len(bad_responses) > before_r:
                print("   HTTP:", json.dumps(bad_responses[before_r:before_r + 3], ensure_ascii=False))

        print("")
        print("=== TONG HOP LOI ===")
        print("CONSOLE_ERRORS:", json.dumps(console_errors, ensure_ascii=False))
        print("PAGE_ERRORS:", json.dumps(page_errors, ensure_ascii=False))
        print("BAD_RESPONSES:", json.dumps(bad_responses, ensure_ascii=False))

        await browser.close()


asyncio.run(main())
