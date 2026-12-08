# -*- coding: utf-8 -*-
import asyncio, os, json
from playwright.async_api import async_playwright

OUT = "/workspace/hanzi-master/docs/screenshots"
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3118")

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        await page.goto(BASE + "/chat/sc-hotel-h2", wait_until="networkidle")
        await page.wait_for_timeout(800)

        # Bam nut AI
        ai_tab = page.locator("button:has-text('AI')")
        await ai_tab.first.click()
        await page.wait_for_timeout(400)

        # Goi y tra loi nhanh
        chip = page.locator("button:has-text('你好')")
        if await chip.count() > 0:
            await chip.first.click()
        else:
            box = page.locator("textarea")
            await box.fill("你好")
            await box.press("Enter")
        await page.wait_for_timeout(2500)

        body = await page.inner_text("body")
        print("AI_REPLY_SHOWN:", "请问需要什么帮助吗" in body)
        print("NOTE_SHOWN:", "Dùng 请问" in body)
        await page.screenshot(path=os.path.join(OUT, "10-chat-ai-roleplay.png"), full_page=True)
        print("ERRORS:", json.dumps(errors[:5], ensure_ascii=False))
        await browser.close()

asyncio.run(main())
