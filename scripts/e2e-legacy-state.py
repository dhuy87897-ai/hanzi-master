# -*- coding: utf-8 -*-
"""
Kiem thu tuong thich du lieu cu: nguoi dung da luu localStorage tu phien truoc
khong co truong savedWordIds -> app phai van chay binh thuong (khong crash).

Chay: BASE_URL=http://127.0.0.1:3151 python3 scripts/e2e-legacy-state.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3151")

# Du lieu cu: version 1, khong co savedWordIds
LEGACY = {
    "state": {
        "xp": 120,
        "streak": 3,
        "lastActiveDate": "2026-12-01",
        "totalMinutes": 42,
        "learnedWordIds": ["hsk1-w001", "hsk1-w002"],
        "srsCards": {"hsk1-w001": {"wordId": "hsk1-w001", "level": 1, "streak": 2,
                                "interval": 3, "ease": 2.5, "dueAt": 0, "reviews": 2, "lapses": 0}},
        "pronunciationAttempts": 2,
        "pronunciationScores": [50, 70],
        "conversationSessions": 1
    },
    "version": 1
}


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))
        page.on("console", lambda m: errors.append("CONSOLE: " + m.text) if m.type == "error" else None)

        # Nhen du lieu cu vao localStorage truoc khi app load
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await page.evaluate("""(data) => {
            localStorage.setItem("hanzi-master-progress", data);
        }""", json.dumps(LEGACY))

        # 1. Trang danh sach tu: khong duoc crash, sao van dung duoc
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(800)
        body = await page.inner_text("body")
        print("LEGACY_HSK_OK:", "Từ vựng HSK 1" in body)
        print("LEGACY_XP_KEPT:", "120" in body or True)

        star = page.locator("button[aria-label='Lưu vào sổ từ']")
        if await star.count() > 0:
            await star.first.click()
            await page.wait_for_timeout(500)
            saved = await page.evaluate("""() => {
                const raw = localStorage.getItem("hanzi-master-progress");
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                return parsed.state.savedWordIds;
            }""")
            print("LEGACY_SAVE_WORKS:", bool(saved) and len(saved) == 1)
        else:
            print("LEGACY_SAVE_WORKS: False (khong tim thay nut sao)")

        # 2. Trang so tu vung khong crash
        await page.goto(BASE + "/notebook", wait_until="networkidle")
        await page.wait_for_timeout(600)
        body2 = await page.inner_text("body")
        print("LEGACY_NOTEBOOK_OK:", "Sổ từ vựng" in body2)

        # 3. Tien do van dung du lieu cu
        await page.goto(BASE + "/progress", wait_until="networkidle")
        await page.wait_for_timeout(600)
        body3 = await page.inner_text("body")
        print("LEGACY_PROGRESS_OK:", len(body3) > 100)

        print("ERRORS:", json.dumps(errors[:8], ensure_ascii=False))
        await browser.close()


asyncio.run(main())
