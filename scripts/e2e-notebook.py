# -*- coding: utf-8 -*-
"""
Kiem thu tinh nang so tu vung: luu tu tu danh sach HSK, xem lai va on nhanh.

Chay: BASE_URL=http://127.0.0.1:3130 python3 scripts/e2e-notebook.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

OUT = "/workspace/hanzi-master/docs/screenshots"
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3130")


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=2)
        page = await ctx.new_page()
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        # 1. Luu tu dau tien trong danh sach HSK
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(500)
        star = page.locator("button[aria-label='Lưu vào sổ từ']")
        count = await star.count()
        print("STAR_BUTTONS:", count)
        if count == 0:
            print("STAR NOT FOUND")
            await browser.close()
            return
        await star.first.click()
        await page.wait_for_timeout(400)

        # 2. Mo so tu vung
        await page.goto(BASE + "/notebook", wait_until="networkidle")
        await page.wait_for_timeout(600)
        body = await page.inner_text("body")
        print("NOTEBOOK_HAS_WORD:", "Danh sách (1)" in body)
        await page.screenshot(path=os.path.join(OUT, "11-notebook.png"), full_page=True)

        # 3. Che do on nhanh
        await page.locator("button:has-text('Ôn tập nhanh')").first.click()
        await page.wait_for_timeout(400)
        reveal = page.locator("button:has-text('Xem đáp án')")
        if await reveal.count() > 0:
            await reveal.first.click()
            await page.wait_for_timeout(400)
        body2 = await page.inner_text("body")
        print("REVIEW_REVEALED:", "Xem đáp án" not in body2 and "Chưa biết" in body2)
        await page.screenshot(path=os.path.join(OUT, "12-notebook-review.png"), full_page=True)

        known = page.locator("button:has-text('Đã biết')")
        if await known.count() > 0:
            await known.first.click()
            await page.wait_for_timeout(400)
        body3 = await page.inner_text("body")
        print("ANSWER_HANDLED:", "Xem đáp án" in body3)

        # 4. Xoa tu khoi so
        await page.locator("button:has-text('Danh sách')").first.click()
        await page.wait_for_timeout(400)
        trash = page.locator("button[aria-label='Xoá khỏi sổ từ']")
        if await trash.count() > 0:
            await trash.first.click()
            await page.wait_for_timeout(400)
        body4 = await page.inner_text("body")
        print("EMPTY_AFTER_DELETE:", "Chưa lưu từ nào" in body4)

        print("ERRORS:", json.dumps(errors[:5], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
