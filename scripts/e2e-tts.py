# -*- coding: utf-8 -*-
"""
Kiem thu TTS phia may chu: route /api/tts + nut "Nghe" trong giao dien.

Can mock server (scripts/mock-llm.js) va app chay voi OPENAI_API_KEY.
Chay: BASE_URL=http://127.0.0.1:3131 python3 scripts/e2e-tts.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3131")


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        # 1. GET /api/tts
        resp = await page.request.get(BASE + "/api/tts")
        data = await resp.json()
        print("TTS_AVAILABLE:", data.get("available"), "| provider:", data.get("provider"))

        # 2. POST /api/tts tra ve audio
        resp2 = await page.request.post(
            BASE + "/api/tts",
            data={"text": "你好，请问需要什么帮助吗？", "speed": 1, "format": "wav"},
        )
        body = await resp2.body()
        print("TTS_HTTP:", resp2.status, "| bytes:", len(body), "| type:", resp2.headers.get("content-type"))

        # 3. Trinh duyet goi /api/tts khi bam nut Nghe
        calls = []
        page.on("request", lambda r: calls.append(r.url) if "/api/tts" in r.url else None)

        await page.goto(BASE + "/pronounce", wait_until="networkidle")
        await page.wait_for_timeout(600)
        listen = page.locator("button:has-text('Nghe tốc độ bình thường')")
        if await listen.count() > 0:
            await listen.first.click()
            await page.wait_for_timeout(2500)
        else:
            print("LISTEN BUTTON NOT FOUND")
        print("TTS_CALLED_IN_UI:", len(calls) > 0, "| calls:", len(calls))

        # 4. Nut nghe cham
        slow = page.locator("button:has-text('Nghe chậm')")
        if await slow.count() > 0:
            await slow.first.click()
            await page.wait_for_timeout(2000)
        print("TTS_CALLS_TOTAL:", len(calls))

        print("ERRORS:", json.dumps(errors[:5], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
