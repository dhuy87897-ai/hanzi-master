#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Kiem tra giao dien trang /account o hai che do:

  1. Ban co may chu (Next.js server)  -> co form dang ky / dang nhap.
  2. Ban tinh (static export)          -> hien huong dan, KHONG co form.

Chay:
  BASE_URL=http://127.0.0.1:3297 python3 scripts/e2e-account-ui.py
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3297")
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "screenshots")
os.makedirs(OUT, exist_ok=True)

errors = []


def check(name, ok, extra=""):
    print(("  OK  " if ok else "  LOI ") + name + (" -> " + str(extra) if extra else ""))
    if not ok:
        errors.append(name + (" -> " + str(extra) if extra else ""))


async def main():
    console_errors = []
    page_errors = []

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(8000)
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        await page.goto(BASE + "/account", wait_until="networkidle")
        await page.wait_for_timeout(600)

        body = await page.inner_text("body")
        has_email = await page.locator("input[type='email']").count() > 0
        has_password = await page.locator("input[type='password']").count() > 0
        static_hint = "bản web tĩnh" in body or "ban web tinh" in body.lower()

        print("Che do:", "TINH" if static_hint else "MAY CHU")

        if static_hint:
            check("Bản tĩnh không có ô mật khẩu", not has_password)
            check("Bản tĩnh không có ô email", not has_email)
            check("Bản tĩnh có hướng dẫn chạy máy chủ", "npm run build" in body)
            check("Bản tĩnh nói rõ tiến độ vẫn lưu trên máy", "localStorage" in body)
            await page.screenshot(path=os.path.join(OUT, "15-account-static.png"), full_page=True, scale="css")
            print("  -> 15-account-static.png")
        else:
            check("Có ô email", has_email)
            check("Có ô mật khẩu", has_password)
            check("Có nút đăng nhập", await page.locator("form button[type='submit']").count() > 0)

            # Đăng ký thật rồi chụp ảnh trạng thái đã đăng nhập.
            email = f"ui-{int(__import__('time').time())}@hanzi.test"
            # Chuyen sang tab "Dang ky" truoc khi dien form.
            await page.get_by_role("button", name=re.compile("^" + "\u0110\u0103ng k\u00fd" + "$")).first.click()
            await page.wait_for_timeout(200)
            await page.fill("input[type='email']", email)
            await page.fill("input[type='password']", "matkhau123")
            await page.locator("form button[type='submit']").first.click()
            await page.wait_for_timeout(1500)
            body2 = await page.inner_text("body")
            check("Đăng ký tại giao diện thành công", email in body2, body2[:120].replace("\n", " "))
            check("Có trạng thái đồng bộ", "Đồng bộ" in body2 or "đồng bộ" in body2)
            await page.screenshot(path=os.path.join(OUT, "14-account-signedin.png"), full_page=True, scale="css")
            print("  -> 14-account-signedin.png")

        check("Không có lỗi console", not console_errors, json.dumps(console_errors[:3], ensure_ascii=False))
        check("Không có lỗi trang", not page_errors, json.dumps(page_errors[:3], ensure_ascii=False))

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