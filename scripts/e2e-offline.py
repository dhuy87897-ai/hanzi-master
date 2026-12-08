#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Kiem tra che do offline: service worker phai phuc vu duoc trang khi mat mang.

Chay: BASE_URL=http://127.0.0.1:3170 python3 scripts/e2e-offline.py
"""
import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3170")


async def main():
    problems = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 1280, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(15000)

        # 1. Can service worker kich hoat
        await page.goto(BASE + "/", wait_until="networkidle")
        state = await page.evaluate("""async () => {
            if (!('serviceWorker' in navigator)) return 'khong-ho-tro';
            const reg = await navigator.serviceWorker.getRegistration();
            if (!reg) return 'chua-dang-ky';
            await navigator.serviceWorker.ready;
            return reg.active ? 'active' : 'khong-active';
        }""")
        print("Trang thai service worker:", state)
        if state != "active":
            problems.append(f"service worker khong active: {state}")

        # 2. Reload de trang duoc SW dieu khien
        await page.reload(wait_until="networkidle")
        await page.wait_for_timeout(1200)
        controlled = await page.evaluate("() => !!navigator.serviceWorker.controller")
        print("Trang duoc SW dieu khien:", controlled)
        if not controlled:
            problems.append("trang khong duoc service worker dieu khien sau reload")

        # 3. Tat mang -> tai lai tung trang trong shell
        await ctx.set_offline(True)
        print("Da tat mang (offline)")
        for path in ["/", "/chat", "/hsk", "/notebook", "/progress", "/pronounce"]:
            try:
                await page.goto(BASE + path, wait_until="domcontentloaded")
                await page.wait_for_timeout(900)
                body = (await page.inner_text("body")).strip()
                empty = len(body) < 40
                print(f"  offline {path}: {len(body)} ky tu" + ("  <-- RONG" if empty else ""))
                if empty:
                    problems.append(f"offline {path}: trang rong")
            except Exception as e:
                problems.append(f"offline {path}: {str(e)[:100]}")
                print(f"  offline {path}: LOI {str(e)[:100]}")
        await ctx.set_offline(False)

        print("")
        print("=== TONG HOP ===")
        if problems:
            for x in problems:
                print(" -", x)
        else:
            print("KHONG CO VAN_DE")
        await browser.close()


asyncio.run(main())
