#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Kiem tra tai khoan + dong bo tien do qua hai "thiet bi".

Chay: BASE_URL=http://127.0.0.1:3190 python3 scripts/e2e-account.py
"""
import asyncio, os, json, time
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3190")
# Email duy nhat moi lan chay de khong va cham tai khoan da co.
EMAIL = os.environ.get("TEST_EMAIL", f"hocvien-{int(time.time())}@example.com")
PASSWORD = "matkhau123"
NAME = "Lan Hoc Vien"

problems = []


def check(label, value, expect=True):
    ok = bool(value) is expect
    print(f"  {'OK ' if ok else 'LOI'} {label}: {value}")
    if not ok:
        problems.append(f"{label}: {value}")


async def read_progress(page):
    return await page.evaluate("""() => {
        const raw = localStorage.getItem('hanzi-master-progress');
        if (!raw) return null;
        const s = JSON.parse(raw).state || {};
        return { xp: s.xp, learned: (s.learnedWordIds || []).length, saved: (s.savedWordIds || []).length };
    }""")


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # === Thiet bi 1: dang ky + hoc ===
        ctx1 = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx1.new_page()
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGEERROR: " + str(e)))

        await page.goto(BASE + "/account", wait_until="networkidle")
        await page.wait_for_timeout(600)
        await page.click("button:has-text('Đăng ký')")
        await page.fill("input[type='email']", EMAIL)
        await page.fill("input[type='password']", PASSWORD)
        await page.fill("input[placeholder='Ví dụ: Lan']", NAME)
        await page.click("form button[type='submit']")
        await page.wait_for_timeout(2500)

        body = await page.inner_text("body")
        check("Đăng ký thành công", "Đã đăng nhập" in body)
        check("Hiện email tài khoản", EMAIL in body)

        # Hoc: danh dau 1 tu da hoc + luu 1 tu vao so tu vung
        await page.goto(BASE + "/hsk/1", wait_until="networkidle")
        await page.wait_for_timeout(700)
        await page.locator("button[aria-label='Đánh dấu đã học']").first.click()
        await page.wait_for_timeout(400)
        await page.locator("button[aria-label='Lưu vào sổ từ']").first.click()
        await page.wait_for_timeout(500)

        local = await read_progress(page)
        check("Tiến độ lưu cục bộ", local and local["learned"] >= 1, True)
        check("XP tăng", local and local["xp"] >= 5, True)
        print("   ", json.dumps(local, ensure_ascii=False))

        # Cho auto-sync day len (debounce 4s + vong dong bo)
        await page.wait_for_timeout(12000)
        server = await page.evaluate("""async () => {
            const r = await fetch('/api/sync', { credentials: 'same-origin' });
            if (!r.ok) return null;
            const d = await r.json();
            return d.progress;
        }""")
        check("Máy chủ đã nhận tiến độ", server is not None, True)
        check("Máy chủ lưu đúng số từ đã học", server and len(server.get("learnedWordIds") or []) >= 1, True)
        check("Máy chủ lưu XP", server and server.get("xp", 0) >= 5, True)
        print("    server:", json.dumps({k: v for k, v in (server or {}).items() if k != "srsCards"}, ensure_ascii=False)[:200])

        await ctx1.close()

        # === Thiet bi 2: context moi (khong co localStorage) -> dang nhap lai ===
        ctx2 = await browser.new_context(viewport={"width": 1280, "height": 900})
        page2 = await ctx2.new_page()
        page2.set_default_timeout(12000)
        await page2.goto(BASE + "/account", wait_until="networkidle")
        await page2.wait_for_timeout(800)
        await page2.fill("input[type='email']", EMAIL)
        await page2.fill("input[type='password']", PASSWORD)
        await page2.click("form button[type='submit']")
        await page2.wait_for_timeout(3000)

        body2 = await page2.inner_text("body")
        check("Đăng nhập lại được", "Đã đăng nhập" in body2)

        restored = await read_progress(page2)
        check("Tiến độ được khôi phục trên máy mới", restored and restored["learned"] >= 1, True)
        check("XP được khôi phục", restored and restored["xp"] >= 5, True)
        print("   ", json.dumps(restored, ensure_ascii=False))

        # Mat khau sai -> bi tu choi
        await page2.click("button:has-text('Đăng xuất')")
        await page2.wait_for_timeout(1500)
        await page2.fill("input[type='email']", EMAIL)
        await page2.fill("input[type='password']", "sai-mat-khau")
        await page2.click("form button[type='submit']")
        await page2.wait_for_timeout(1500)
        body3 = await page2.inner_text("body")
        check("Sai mật khẩu bị từ chối", "không đúng" in body3.lower())

        check("Không có lỗi trang", errors == [], True)
        if errors:
            print("   ", json.dumps(errors[:3], ensure_ascii=False))

        await browser.close()

    print("")
    print("=== TONG HOP ===")
    if problems:
        print("VAN DE (%d):" % len(problems))
        for x in problems:
            print(" -", x)
    else:
        print("KHONG CO VAN_DE")


asyncio.run(main())
