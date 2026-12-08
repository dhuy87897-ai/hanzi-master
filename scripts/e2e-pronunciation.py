# -*- coding: utf-8 -*-
import asyncio, os, json
from playwright.async_api import async_playwright

OUT = "/workspace/hanzi-master/docs/screenshots"
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3113")

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=[
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
            "--autoplay-policy=no-user-gesture-required",
        ])
        ctx = await browser.new_context(
            viewport={"width": 1280, "height": 900},
            device_scale_factor=2,
            permissions=["microphone"],
        )
        page = await ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        # --- 1. Phong lab phat am: thu ghi that voi mic gia ---
        await page.goto(BASE + "/pronounce", wait_until="networkidle")
        await page.wait_for_timeout(600)
        await page.screenshot(path=os.path.join(OUT, "05-pronounce-lab.png"), full_page=True)

        mic = page.locator("button[aria-label='Bắt đầu ghi']")
        if await mic.count() > 0:
            await mic.first.click()
            await page.wait_for_timeout(3000)
            stop = page.locator("button[aria-label='Dừng ghi']")
            if await stop.count() > 0:
                await stop.first.click()
            await page.wait_for_timeout(2500)
            await page.screenshot(path=os.path.join(OUT, "06-pronounce-result.png"), full_page=True)
            body = await page.inner_text("body")
            print("RESULT_HAS_SCORE:", "điểm" in body)
            print("RESULT_TEXT:", body[:1200].replace("\n", " | ")[:1200])
        else:
            print("MIC BUTTON NOT FOUND")

        # --- 2. Flashcard SRS ---
        await page.goto(BASE + "/hsk/2/flashcards", wait_until="networkidle")
        await page.wait_for_timeout(400)
        reveal = page.locator("button:has-text('Xem đáp án')")
        if await reveal.count() > 0:
            await reveal.first.click()
            await page.wait_for_timeout(300)
        await page.screenshot(path=os.path.join(OUT, "07-flashcard.png"), full_page=True)

        # --- 3. Quiz ---
        await page.goto(BASE + "/hsk/2/quiz", wait_until="networkidle")
        await page.wait_for_timeout(400)
        start = page.locator("button:has-text('Bắt đầu')")
        if await start.count() > 0:
            await start.first.click()
            await page.wait_for_timeout(400)
        await page.screenshot(path=os.path.join(OUT, "08-quiz.png"), full_page=True)

        # --- 4. Chat voi o mic ---
        await page.goto(BASE + "/chat/sc-hotel-h2", wait_until="networkidle")
        await page.wait_for_timeout(400)
        await page.screenshot(path=os.path.join(OUT, "09-chat-voice.png"), full_page=True)

        print("CONSOLE_ERRORS:", json.dumps(errors[:10], ensure_ascii=False))
        await browser.close()

asyncio.run(main())
