# -*- coding: utf-8 -*-
import asyncio, os
from playwright.async_api import async_playwright

OUT = "/workspace/hanzi-master/public/icons"
os.makedirs(OUT, exist_ok=True)

HTML = """
<!doctype html><html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:512px; height:512px; display:flex; align-items:center; justify-content:center;
         background:linear-gradient(135deg,#12a58a,#0b7f69); font-family:"Noto Sans CJK SC","Noto Sans SC",sans-serif; }
  .mask { width:100%; height:100%; display:flex; align-items:center; justify-content:center;
          background:linear-gradient(135deg,#12a58a,#0b7f69); }
  .glyph { color:#fff; font-weight:700; line-height:1; }
</style></head><body>
  <div class="mask"><div class="glyph" id="g">汉</div></div>
</body></html>"""

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # Icon thuong: chu Han trong o vuong bo tron
        page = await browser.new_page(viewport={"width": 512, "height": 512})
        await page.set_content(HTML.replace("width:512px; height:512px;", "width:512px; height:512px; border-radius:112px; overflow:hidden;"))
        await page.evaluate("document.querySelector('.glyph').style.fontSize = '300px'")
        await page.wait_for_timeout(300)
        await page.screenshot(path=os.path.join(OUT, "icon-512.png"), omit_background=True)

        # Icon maskable: thu nho chu de an toan vung cat
        page2 = await browser.new_page(viewport={"width": 512, "height": 512})
        await page2.set_content(HTML)
        await page2.evaluate("document.querySelector('.glyph').style.fontSize = '220px'")
        await page2.wait_for_timeout(300)
        await page2.screenshot(path=os.path.join(OUT, "icon-maskable-512.png"))

        # Icon 192
        page3 = await browser.new_page(viewport={"width": 192, "height": 192}, device_scale_factor=1)
        await page3.set_content(HTML.replace("width:512px; height:512px;", "width:192px; height:192px; border-radius:42px; overflow:hidden;"))
        await page3.evaluate("document.querySelector('.glyph').style.fontSize = '112px'")
        await page3.wait_for_timeout(300)
        await page3.screenshot(path=os.path.join(OUT, "icon-192.png"), omit_background=True)

        # Favicon + apple touch icon
        await page.screenshot(path="/workspace/hanzi-master/src/app/apple-icon.png", omit_background=True)

        await browser.close()
    print("icons generated")

asyncio.run(main())
