
const playwright = require('playwright');

async function main() {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:3000');

  // Wait for the hero grid to be populated
  await page.waitForSelector('.hero-card');

  // Get the first hero card image source
  const firstImageSrc = await page.$eval('.hero-img', img => img.src);
  console.log(`First hero image source: ${firstImageSrc}`);

  await browser.close();
}

main();
