# -*- coding: utf-8 -*-
"""
Quet tuong tac sau: bai quiz, flashcard, chat, duyet tu, phong lab, tien do.

Chay: BASE_URL=http://127.0.0.1:3150 python3 scripts/e2e-interact.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3150")


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))
        page.on("console", lambda m: errors.append("CONSOLE: " + m.text) if m.type == "error" else None)

        # ---------- 1. QUIZ: tra loi het 10 cau ----------
        await page.goto(BASE + "/hsk/1/quiz", wait_until="networkidle")
        await page.locator("button:has-text('Bắt đầu')").first.click()
        await page.wait_for_timeout(400)
        kinds_seen = set()
        answered = 0
        for step in range(12):
            body = await page.inner_text("body")
            if "Xem kết quả" not in body and "Câu tiếp" not in body:
                break
            # Cau xep tu: bam cac token roi kiem tra
            check_btn = page.locator("button:has-text('Kiểm tra')")
            if await check_btn.count() > 0:
                kinds_seen.add("order")
                # container 0 = vung da chon, container 1 = hang token chua chon
                pool = page.locator("div.flex.flex-wrap.gap-2").nth(1)
                n = await pool.locator("button").count()
                for i in range(n):
                    await pool.locator("button").nth(i).click()
                    await page.wait_for_timeout(40)
                await check_btn.first.click()
            else:
                options = page.locator("div.grid.gap-2 > button")
                cnt = await options.count()
                if cnt == 0:
                    break
                if "Nghe từ này" in body:
                    kinds_seen.add("listen")
                elif "Dịch sang tiếng Trung" in body:
                    kinds_seen.add("translate")
                elif "Điền từ còn thiếu" in body:
                    kinds_seen.add("fill")
                else:
                    kinds_seen.add("meaning")
                await options.nth(0).click()
            await page.wait_for_timeout(250)
            body2 = await page.inner_text("body")
            if "Câu tiếp" in body2 or "Xem kết quả" in body2:
                answered += 1
                nxt = page.locator("button:has-text('Câu tiếp'), button:has-text('Xem kết quả')")
                if await nxt.count() > 0:
                    await nxt.first.click()
                    await page.wait_for_timeout(250)
        await page.wait_for_timeout(400)
        body3 = await page.inner_text("body")
        print("QUIZ_ANSWERED:", answered)
        print("QUIZ_KINDS:", sorted(kinds_seen))
        print("QUIZ_RESULT_SHOWN:", "/10" in body3 or "Bạn đúng" in body3)
        # ---------- 2. FLASHCARD ----------
        await page.goto(BASE + "/hsk/1/flashcards", wait_until="networkidle")
        await page.wait_for_timeout(400)
        reveal = page.locator("button:has-text('Xem đáp án')")
        if await reveal.count() > 0:
            await reveal.first.click()
            await page.wait_for_timeout(300)
        body = await page.inner_text("body")
        print("FLASHCARD_REVEALED:", "Xem đáp án" not in body)
        all_buttons = page.locator("button")
        print("FLASHCARD_BUTTONS:", await all_buttons.count())

        # ---------- 3. DUYET TU: bat/tat pinyin + tim kiem ----------
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(400)
        before = await page.inner_text("body")
        pinyin_btn = page.locator("button:has-text('Pinyin')").first
        await pinyin_btn.click()
        await page.wait_for_timeout(300)
        after = await page.inner_text("body")
        print("TOGGLE_PINYIN_CHANGED:", before != after)
        await pinyin_btn.click()
        await page.wait_for_timeout(200)

        search = page.locator("input[placeholder*='Tìm chữ Hán']")
        await search.fill("ni hao")
        await page.wait_for_timeout(600)
        body = await page.inner_text("body")
        print("SEARCH_PLAIN_PINYIN:", "你好" in body)
        await search.fill("")
        await page.wait_for_timeout(300)

        # ---------- 4. CHAT: goi y tra loi ----------
        await page.goto(BASE + "/chat/sc-hotel-h2", wait_until="networkidle")
        await page.wait_for_timeout(600)
        chips = page.locator("button.hanzi, button[class*='rounded-xl']")
        cnt = await chips.count()
        print("CHAT_BUTTONS:", cnt)
        body_before = await page.inner_text("body")
        for i in range(min(cnt, 12)):
            btn = chips.nth(i)
            try:
                txt = (await btn.inner_text()).strip()
            except Exception:
                continue
            if txt and any("\u4e00" <= ch <= "\u9fa5" for ch in txt):
                await btn.click()
                break
        await page.wait_for_timeout(1200)
        body_after = await page.inner_text("body")
        print("CHAT_REPLY_CHANGED:", body_before != body_after)

        # ---------- 5. PHONG LAB: doi cau ----------
        await page.goto(BASE + "/pronounce", wait_until="networkidle")
        await page.wait_for_timeout(600)
        body1 = await page.inner_text("body")
        nxt = page.locator("button:has-text('Câu khác')")
        if await nxt.count() > 0:
            await nxt.first.click()
            await page.wait_for_timeout(600)
        body2 = await page.inner_text("body")
        print("PRONOUNCE_NEXT_SENTENCE:", body1 != body2)

        # ---------- 6. TIEN DO ----------
        await page.goto(BASE + "/progress", wait_until="networkidle")
        await page.wait_for_timeout(700)
        html = await page.content()
        body = await page.inner_text("body")
        print("PROGRESS_HAS_SVG:", "<svg" in html.lower())
        print("PROGRESS_TEXT_LEN:", len(body))

        print("ERRORS:", json.dumps(errors[:8], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
