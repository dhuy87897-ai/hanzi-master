#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Bam moi nut tren moi trang va bat loi console/pageerror.

Sweep (chi mo trang) khong lo ra loi "anh huong": moi nut duoc bam that,
dung khong, trang khong crash. Moi trang chi nap lai mot lan de chay nhanh.

Chay: BASE_URL=http://127.0.0.1:3170 python3 scripts/e2e-click-all.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3170")

PAGES = [
    ("trang chu", "/"),
    ("danh sach kich ban", "/chat"),
    ("khung chat", "/chat/sc-hotel-h2"),
    ("danh sach HSK", "/hsk"),
    ("duyet tu HSK1", "/hsk/1"),
    ("duyet tu HSK4", "/hsk/4"),
    ("flashcard HSK1", "/hsk/1/flashcards"),
    ("flashcard HSK3", "/hsk/3/flashcards"),
    ("quiz HSK1", "/hsk/1/quiz"),
    ("quiz HSK2", "/hsk/2/quiz"),
    ("so tu vung", "/notebook"),
    ("phong lab", "/pronounce"),
    ("tien do", "/progress"),
]

# Nut khong nen bam (xoa du lieu trong localStorage)
SKIP_TEXT = ["xoa", "reset", "dat lai"]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(3500)

        problems = []
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))
        page.on(
            "console",
            lambda m: errors.append("CONSOLE: " + m.text) if m.type == "error" else None,
        )

        total_clicks = 0
        for name, path in PAGES:
            try:
                await page.goto(BASE + path, wait_until="domcontentloaded")
                await page.wait_for_timeout(600)
            except Exception as e:
                problems.append(f"{path}: khong mo duoc - {str(e)[:120]}")
                continue

            labels = await page.evaluate("""() => {
                const out = [];
                const els = document.querySelectorAll('button, [role="button"], summary, a[href]');
                for (const el of els) {
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) continue;
                    const t = (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40);
                    out.push(t);
                }
                return out;
            }""")

            clicked = 0
            for label in labels:
                low = label.lower()
                if any(s in low for s in SKIP_TEXT):
                    continue
                before = len(errors)
                try:
                    n = await page.evaluate("""(label) => {
                        const els = [...document.querySelectorAll('button, [role="button"], summary, a[href]')];
                        const el = els.find(e => {
                            const r = e.getBoundingClientRect();
                            if (r.width === 0 || r.height === 0) return false;
                            return (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40) === label;
                        });
                        if (!el) return 0;
                        el.click();
                        return 1;
                    }""", label)
                    if not n:
                        continue
                    clicked += 1
                    await page.wait_for_timeout(320)
                except Exception as e:
                    msg = str(e)
                    if "Timeout" in msg or "net::" in msg or "Target" in msg:
                        continue
                    problems.append(f"{path} nut[{label!r}]: {msg[:120]}")
                    continue
                if len(errors) > before:
                    problems.append(
                        f"{path} nut[{label!r}] -> {json.dumps(errors[before:], ensure_ascii=False)[:300]}"
                    )
                # Neu bam xong bi dieu huong sang trang khac -> quay lai
                if not page.url.rstrip("/").startswith((BASE + path).rstrip("/")):
                    try:
                        await page.goto(BASE + path, wait_until="domcontentloaded")
                        await page.wait_for_timeout(400)
                    except Exception:
                        pass

            total_clicks += clicked
            print(f"[{name}] {path}: {clicked}/{len(labels)} nut da bam")

        print("")
        print("=== TONG HOP ===")
        print("TONG_NUT_DA_BAM:", total_clicks)
        if problems:
            print("VAN_DE (%d):" % len(problems))
            for x in problems:
                print(" -", x)
        else:
            print("KHONG CO VAN_DE")
        if errors:
            print("LOI_CONSOLE_TONG:", json.dumps(errors, ensure_ascii=False)[:2000])
        else:
            print("KHONG CO LOI CONSOLE/PAGEERROR")

        await browser.close()


asyncio.run(main())
