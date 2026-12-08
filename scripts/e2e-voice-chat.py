# -*- coding: utf-8 -*-
"""
Kiem thu chat bang giong noi + kiem tra tran bo cuc tren mobile.

Chay: BASE_URL=http://127.0.0.1:3151 python3 scripts/e2e-voice-chat.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3151")

PAGES = ["/", "/chat", "/chat/sc-hotel-h2", "/hsk", "/hsk/1", "/hsk/1/flashcards",
         "/hsk/1/quiz", "/notebook", "/pronounce", "/progress"]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=[
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
            "--autoplay-policy=no-user-gesture-required",
        ])
        errors = []

        # ---------- A. Chat tra loi bang giong noi ----------
        ctx = await browser.new_context(
            viewport={"width": 1280, "height": 900},
            device_scale_factor=2,
            permissions=["microphone"],
        )
        page = await ctx.new_page()
        page.set_default_timeout(12000)
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))
        page.on("console", lambda m: errors.append("CONSOLE: " + m.text) if m.type == "error" else None)

        await page.goto(BASE + "/chat/sc-greeting-h1", wait_until="networkidle")
        await page.wait_for_timeout(800)
        mic = page.locator("button[aria-label='Ghi âm trả lời']")
        print("VOICE_MIC_FOUND:", await mic.count())
        if await mic.count() > 0:
            await mic.first.click()
            await page.wait_for_timeout(3000)
            stop = page.locator("button[aria-label='Dừng ghi']")
            if await stop.count() > 0:
                await stop.first.click()
            await page.wait_for_timeout(3000)
            body = await page.inner_text("body")
            print("VOICE_RESULT_SHOWN:", "điểm" in body or "Phát âm tốt" in body or "Không nhận dạng" in body)
            send = page.locator("button:has-text('Gửi')")
            print("VOICE_SEND_BUTTON:", await send.count())
            if await send.count() > 0:
                await send.first.click()
                await page.wait_for_timeout(800)
                body2 = await page.inner_text("body")
                print("VOICE_SENT:", body2 != body)
        # ---------- B. Tran bo cuc tren mobile ----------
        mctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        mpage = await mctx.new_page()
        mpage.set_default_timeout(12000)
        mpage.on("pageerror", lambda e: errors.append("MOBILE PAGEERROR: " + str(e)))
        print("")
        for path in PAGES:
            await mpage.goto(BASE + path, wait_until="networkidle")
            await mpage.wait_for_timeout(500)
            m = await mpage.evaluate("""() => ({
                scrollW: document.documentElement.scrollWidth,
                innerW: window.innerWidth,
                bodyH: document.body.scrollHeight
            })""")
            overflow = m["scrollW"] - m["innerW"]
            flag = "OK" if overflow <= 1 else f"TRAN {overflow}px"
            print(f"[mobile] {path} -> {flag}")

        # ---------- C. Doi cap HSK tren trang phat am ----------
        await page.goto(BASE + "/pronounce", wait_until="networkidle")
        await page.wait_for_timeout(600)
        body1 = await page.inner_text("body")
        lvl2 = page.locator("button:has-text('HSK 2')")
        if await lvl2.count() > 0:
            await lvl2.first.click()
            await page.wait_for_timeout(700)
        body2 = await page.inner_text("body")
        print("")
        print("PRONOUNCE_LEVEL_SWITCH:", body1 != body2)

        print("ERRORS:", json.dumps(errors[:8], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
