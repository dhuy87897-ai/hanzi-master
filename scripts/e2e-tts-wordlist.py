#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Kiem tra chuc nang "nghe doc" trong phan tu vung:

  - /hsk/[cap]            : nut loa tren moi the tu + nut loa cho cau vi du
  - /hsk/[cap]/flashcards : nut Nghe / Cham tren the hien tai

App phat am theo hai duong:
  1. Web Speech API (speechSynthesis) - khi khong co may chu / khong co khoa API
  2. TTS may chu (/api/tts)            - khi co OPENAI_API_KEY

Script nay chan ca hai duong:
  - ghi lai moi doan tieng goi qua speechSynthesis.speak
  - ghi lai moi request POST /api/tts (body chua text can doc)

Chay:
  BASE_URL=http://127.0.0.1:3196 python3 scripts/e2e-tts-wordlist.py
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3196")

errors = []
console_errors = []
tts_requests = []


def check(name, ok, extra=""):
    print(("  OK  " if ok else "  LOI ") + name + (" -> " + str(extra) if extra else ""))
    if not ok:
        errors.append(name + (" -> " + str(extra) if extra else ""))


# Script chen vao trinh duyet: ghi lai nhung doan tieng phat qua Web Speech.
STUB = """
(() => {
  window.__spoken = [];
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.speak = (u) => {
    window.__spoken.push({ text: u.text, lang: u.lang, rate: u.rate });
    setTimeout(() => { try { u.onstart && u.onstart(); } catch (e) {} }, 10);
    setTimeout(() => { try { u.onend && u.onend(); } catch (e) {} }, 250);
  };
})();
"""


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        await ctx.add_init_script(STUB)
        page = await ctx.new_page()
        page.set_default_timeout(8000)
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

        def on_request(req):
            # Duong TTS may chu: body chua { text, speed }.
            if req.method == "POST" and "/api/tts" in req.url:
                try:
                    data = json.loads(req.post_data or "{}")
                    tts_requests.append({"text": data.get("text", ""), "speed": data.get("speed", 1)})
                except Exception:
                    pass

        page.on("request", on_request)

        async def spoken():
            """Tat ca doan tieng da phat, goi y ca hai duong."""
            web = await page.evaluate("window.__spoken")
            # Chu hoa hai duong ve cung khoa "rate" de so sanh duoc.
            web_items = [{"text": x["text"], "lang": x["lang"], "rate": x["rate"]} for x in web]
            server_items = [
                {"text": x["text"], "lang": "zh-CN", "rate": x["speed"]} for x in tts_requests
            ]
            return web_items + server_items

        async def reset():
            await page.evaluate("window.__spoken = []")
            tts_requests.clear()

        # ---- 1. Danh sach tu vung -------------------------------------
        print("Danh sach tu vung:", BASE + "/hsk/1")
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(400)

        cards = page.locator("li:has(button[aria-label^='Nghe đọc từ'])")
        total = await cards.count()
        check("Moi the tu co nut loa", total > 0, f"{total} the")

        first = cards.first
        # Chu Han cua tu nam o <p class="hanzi">; cau vi du dung <span class="hanzi">.
        word_zh = (await first.locator("p.hanzi").first.inner_text()).strip()
        btn = first.locator("button[aria-label^='Nghe đọc từ']").first
        await reset()
        await btn.click()
        await page.wait_for_timeout(600)

        got = await spoken()
        check("Bam nut loa -> phat dung tu", bool(got) and got[0]["text"] == word_zh,
              json.dumps(got[:2], ensure_ascii=False))

        # Trang thai "dang doc" phai tat sau khi phat xong.
        await page.wait_for_timeout(1200)
        active = await btn.evaluate("el => el.className.includes('text-brand-600')")
        check("Nut loa tat danh dau sau khi doc xong", not active)

        # ---- 2. Nut loa cho cau vi du ----------------------------------
        ex_btn = page.locator("button[aria-label='Nghe câu ví dụ']").first
        has_example = await ex_btn.count() > 0
        check("Co nut loa cho cau vi du", has_example)
        if has_example:
            ex_text = await ex_btn.evaluate(
                "el => el.closest('p').querySelector('span.hanzi').textContent"
            )
            await reset()
            await ex_btn.click()
            await page.wait_for_timeout(600)
            got2 = await spoken()
            check("Phat dung cau vi du", bool(got2) and got2[0]["text"] == ex_text.strip(),
                  json.dumps(got2[:1], ensure_ascii=False))

        # ---- 3. Flashcard ---------------------------------------------
        print("Flashcard:", BASE + "/hsk/1/flashcards")
        await page.goto(BASE + "/hsk/1/flashcards", wait_until="networkidle")
        await page.wait_for_timeout(400)
        nghe = page.locator("button[aria-label^='Nghe đọc từ']")
        check("Flashcard co nut Nghe", await nghe.count() > 0)
        if await nghe.count() > 0:
            card_zh = (await page.locator("p.hanzi").first.inner_text()).strip()
            await reset()
            await nghe.first.click()
            await page.wait_for_timeout(600)
            got3 = await spoken()
            check("Flashcard phat tieng", bool(got3) and got3[0]["text"] == card_zh,
                  json.dumps(got3[:1], ensure_ascii=False))

        slow = page.locator("button[aria-label='Nghe chậm']")
        check("Flashcard co nut Nghe cham", await slow.count() > 0)
        if await slow.count() > 0:
            await reset()
            await slow.first.click()
            await page.wait_for_timeout(600)
            got4 = await spoken()
            check("Nut cham phat o toc do cham", bool(got4) and float(got4[0]["rate"]) < 1,
                  json.dumps(got4[:1], ensure_ascii=False))

        check("Khong co loi console", not console_errors, json.dumps(console_errors[:3], ensure_ascii=False))

        await browser.close()

    print("")
    print("=== TONG HOP ===")
    if errors:
        print("CO VAN DE:")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print("KHONG CO VAN DE")


asyncio.run(main())
