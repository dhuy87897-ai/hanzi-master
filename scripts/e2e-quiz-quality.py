# -*- coding: utf-8 -*-
"""
Kiem tra chat luong cau hoi tu sinh trong bai quiz: 5 dang, dap an co bi lo ra?

Chay: BASE_URL=http://127.0.0.1:3170 python3 scripts/e2e-quiz-quality.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3170")


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        await page.goto(BASE + "/hsk/2/quiz", wait_until="networkidle")
        await page.locator("button:has-text('Bắt đầu')").first.click()
        await page.wait_for_timeout(400)

        questions = []
        for step in range(12):
            info = await page.evaluate("""() => {
                const surface = document.querySelectorAll('div.rounded-2xl, div.rounded-xl');
                const prompt = document.querySelector('p.text-lg.font-medium.text-ink-900');
                const opts = [...document.querySelectorAll('div.grid.gap-2 > button')].map((b) => b.innerText.trim());
                const tokens = [...document.querySelectorAll('div.space-y-3 div.flex.flex-wrap.gap-2 > button')].map((b) => b.innerText.trim());
                const check = [...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Kiểm tra');
                return {
                    prompt: prompt ? prompt.innerText.trim() : null,
                    py: document.querySelector('p.pinyin') ? document.querySelector('p.pinyin').innerText.trim() : null,
                    opts: opts,
                    tokens: tokens,
                    isOrder: check,
                };
            }""")
            questions.append(info)

            if info["isOrder"]:
                pool = page.locator("div.flex.flex-wrap.gap-2").nth(1)
                n = await pool.locator("button").count()
                for i in range(n):
                    await pool.locator("button").nth(i).click()
                    await page.wait_for_timeout(30)
                await page.locator("button:has-text('Kiểm tra')").first.click()
            else:
                opts = page.locator("div.grid.gap-2 > button")
                if await opts.count() == 0:
                    break
                await opts.nth(0).click()
            await page.wait_for_timeout(200)

            expl = await page.evaluate("""() => {
                const el = document.querySelector('div.rounded-lg.bg-ink-50');
                return el ? el.innerText.trim() : null;
            }""")
            if questions[-1].get("explanation") is None:
                questions[-1]["explanation"] = expl
            nxt = page.locator("button:has-text('Câu tiếp'), button:has-text('Xem kết quả')")
            if await nxt.count() > 0:
                await nxt.first.click()
                await page.wait_for_timeout(200)
            else:
                break

        for i, q in enumerate(questions):
            kind = "order" if q["isOrder"] else ("listen" if not q["prompt"] else "choice")
            print(f"--- Q{i+1} [{kind}] ---")
            print("  prompt:", q["prompt"])
            print("  py    :", q["py"])
            if q["opts"]:
                print("  options:", json.dumps(q["opts"], ensure_ascii=False))
            if q["tokens"]:
                print("  tokens :", json.dumps(q["tokens"], ensure_ascii=False))
            print("  expl   :", q.get("explanation"))

        print("ERRORS:", json.dumps(errors[:5], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
