#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Chup lai toan bo anh giao dien (13 anh) -> docs/screenshots/.

BASE_URL        : may chay production (mac dinh 3170)
AI_BASE_URL     : may co OPENAI_API_KEY (mac dinh 3161) - dung cho anh AI roleplay

Chay: BASE_URL=http://127.0.0.1:3170 AI_BASE_URL=http://127.0.0.1:3161 python3 scripts/screenshot.py
"""
import asyncio, os
from playwright.async_api import async_playwright

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "screenshots")
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3170")
AI_BASE = os.environ.get("AI_BASE_URL", "http://127.0.0.1:3161")


async def shot(page, name, full=True):
    # scale="css" -> anh nhe hon ~4 lan, van du do phan giai cho tai lieu.
    await page.screenshot(path=os.path.join(OUT, name + ".png"), full_page=full, scale="css")
    print("  ->", name + ".png")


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
        page.set_default_timeout(8000)

        print("Chup anh tren", BASE)

        # 01 - trang chu
        await page.goto(BASE + "/", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await shot(page, "01-home")

        # 02 - khung chat kich ban
        await page.goto(BASE + "/chat/sc-restaurant-h1", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await shot(page, "02-chat-scenario")

        # 03 - duyet tu HSK
        await page.goto(BASE + "/hsk/2", wait_until="networkidle")
        await page.wait_for_timeout(500)
        # Trang danh sach tu rat dai -> chi chup khung hinh, de file anh nhe.
        await shot(page, "03-hsk-level", full=False)

        # 04 - giao dien mobile
        await page.set_viewport_size({"width": 390, "height": 844})
        await page.goto(BASE + "/", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await shot(page, "04-mobile-home")
        await page.set_viewport_size({"width": 1280, "height": 900})

        # 05/06 - phong lab phat am voi mic gia
        await page.goto(BASE + "/pronounce", wait_until="networkidle")
        await page.wait_for_timeout(600)
        await shot(page, "05-pronounce-lab")
        mic = page.locator("button[aria-label='Bắt đầu ghi']")
        if await mic.count() > 0:
            await mic.first.click()
            await page.wait_for_timeout(3000)
            stop = page.locator("button[aria-label='Dừng ghi']")
            if await stop.count() > 0:
                await stop.first.click()
            await page.wait_for_timeout(2500)
        await shot(page, "06-pronounce-result")

        # 07 - flashcard SRS
        await page.goto(BASE + "/hsk/2/flashcards", wait_until="networkidle")
        await page.wait_for_timeout(500)
        reveal = page.locator("button:has-text('Xem đáp án')")
        if await reveal.count() > 0:
            await reveal.first.click()
            await page.wait_for_timeout(400)
        await shot(page, "07-flashcard")

        # 08 - quiz
        await page.goto(BASE + "/hsk/2/quiz", wait_until="networkidle")
        await page.wait_for_timeout(500)
        start = page.locator("button:has-text('Bắt đầu')")
        if await start.count() > 0:
            await start.first.click()
            await page.wait_for_timeout(500)
        await shot(page, "08-quiz")

        # 09 - chat voi mic
        await page.goto(BASE + "/chat/sc-hotel-h2", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await shot(page, "09-chat-voice")

        # 11/12 - so tu vung: luu 1 tu truoc, chup danh sach va che do on tap
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(500)
        star = page.locator("button[aria-label='Lưu vào sổ từ']")
        if await star.count() > 0:
            await star.first.click()
            await page.wait_for_timeout(300)
        await page.goto(BASE + "/notebook", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await shot(page, "11-notebook")
        review = page.locator("button:has-text('Ôn tập nhanh')")
        if await review.count() > 0:
            await review.first.click()
            await page.wait_for_timeout(400)
        show = page.locator("button:has-text('Xem đáp án')")
        if await show.count() > 0:
            await show.first.click()
            await page.wait_for_timeout(400)
        await shot(page, "12-notebook-review")

        # 16 - danh sach tu vung voi nut loa (nghe doc)
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(500)
        # Chi chup khung nhin: danh sach 190 tu se ra anh rat dai.
        await shot(page, "16-tts-wordlist", full=False)

        # 17 - flashcard voi nut Nghe / Cham
        await page.goto(BASE + "/hsk/1/flashcards", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await shot(page, "17-tts-flashcard")

        # 13 - trang 404 tieng Viet
        await page.goto(BASE + "/khong-co-trang-nay", wait_until="networkidle")
        await page.wait_for_timeout(400)
        await shot(page, "13-not-found")

        # 10 - AI roleplay (can may co API key)
        try:
            await page.goto(AI_BASE + "/chat/sc-hotel-h2", wait_until="networkidle")
            await page.wait_for_timeout(800)
            ai_tab = page.locator("button:has-text('AI')")
            if await ai_tab.count() > 0 and await ai_tab.first.is_enabled():
                await ai_tab.first.click()
                await page.wait_for_timeout(600)
                box = page.locator("textarea")
                if await box.count() > 0:
                    await box.first.fill("我想预订一个房间。")
                    await page.wait_for_timeout(200)
                    await page.locator("button[aria-label='Gửi']").first.click()
                    await page.wait_for_timeout(3500)
                await shot(page, "10-chat-ai-roleplay")
            else:
                print("  bo qua 10-chat-ai-roleplay: khong co AI")
        except Exception as e:
            print("  bo qua 10-chat-ai-roleplay:", str(e)[:120])

        await browser.close()
    print("screenshots refreshed")


asyncio.run(main())
