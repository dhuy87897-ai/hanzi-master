# -*- coding: utf-8 -*-
"""
Kiem tra kha nang tiep can (a11y): nut khong co ten, phim Tab, dieu huong bang ban phim.

Chay: BASE_URL=http://127.0.0.1:3170 python3 scripts/e2e-a11y.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3170")

PAGES = ["/", "/chat", "/chat/sc-hotel-h2", "/hsk", "/hsk/1", "/hsk/1/flashcards",
         "/hsk/1/quiz", "/notebook", "/pronounce", "/progress"]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        # 1. Nut khong co ten de doc (screen reader khong biet bam gi)
        for path in PAGES:
            await page.goto(BASE + path, wait_until="networkidle")
            await page.wait_for_timeout(400)
            nameless = await page.evaluate("""() => {
                const out = [];
                for (const b of document.querySelectorAll('button, a[href]')) {
                    const label = (b.getAttribute('aria-label') || '').trim();
                    const text = (b.innerText || '').trim();
                    const title = (b.getAttribute('title') || '').trim();
                    if (!label && !text && !title) {
                        out.push(b.tagName + '.' + (b.className || '').toString().slice(0, 40));
                    }
                }
                return out;
            }""")
            if nameless:
                print(f"[{path}] NUT KHONG TEN:", json.dumps(nameless, ensure_ascii=False))
        print("A11Y_SCAN_DONE")
        # 2. Phim Tab co dua toi phan tu tuong tac khong?
        await page.goto(BASE + "/pronounce", wait_until="networkidle")
        await page.wait_for_timeout(500)
        reached = []
        for _ in range(25):
            await page.keyboard.press("Tab")
            info = await page.evaluate("""() => {
                const el = document.activeElement;
                if (!el || el === document.body) return null;
                const r = el.getBoundingClientRect();
                return {
                    tag: el.tagName,
                    label: (el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 30),
                    visible: r.width > 0 && r.height > 0,
                };
            }""")
            if info and info['tag'] in ('BUTTON', 'A', 'INPUT', 'TEXTAREA'):
                reached.append(info['label'] or info['tag'])
        print("TAB_REACHED_COUNT:", len(reached))
        print("TAB_SAMPLE:", json.dumps(reached[:12], ensure_ascii=False))

        # 3. Nhan phim Enter tren nut cua quiz
        await page.goto(BASE + "/hsk/1/quiz", wait_until="networkidle")
        await page.wait_for_timeout(400)
        start = page.locator("button:has-text('Bắt đầu')")
        if await start.count() > 0:
            await start.first.focus()
            await page.keyboard.press("Enter")
            await page.wait_for_timeout(500)
        body = await page.inner_text("body")
        print("QUIZ_START_BY_KEYBOARD:", "Câu 1/" in body)

        # 4. Chat: goi y tra loi bang phim Tab + Enter
        await page.goto(BASE + "/chat/sc-greeting-h1", wait_until="networkidle")
        await page.wait_for_timeout(600)
        box = page.locator("textarea")
        if await box.count() > 0:
            await box.first.focus()
            await box.first.fill("你好")
            await page.keyboard.press("Enter")
            await page.wait_for_timeout(900)
        body = await page.inner_text("body")
        print("CHAT_SEND_BY_KEYBOARD:", "你好" in body)

        print("ERRORS:", json.dumps(errors[:6], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
