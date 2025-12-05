
import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        await page.goto(f'file:///app/index.html')

        # Wait for the console to be visible
        try:
            await page.wait_for_selector('#console-log', state='visible', timeout=5000)
            print("Console is visible.")
        except:
            print("Console not visible.")

        await page.screenshot(path='screenshot.png')
        await browser.close()

asyncio.run(main())
