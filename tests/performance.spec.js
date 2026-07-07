const { test, expect } = require('@playwright/test');

test.describe('Performance optimizations', () => {
  test('Performance optimizations are present in index.html', async ({ page }) => {
    // Using http://localhost:8080 assuming the server is running there during verification
    // This aligns with the "Critical Learning" about using a local server
    await page.goto('http://localhost:8080');

    // 1. Check for absence of @import in style tags
    const styles = await page.locator('style').allInnerTexts();
    for (const style of styles) {
      expect(style).not.toContain('@import');
    }

    // 2. Check for preconnect links
    const preconnects = page.locator('link[rel="preconnect"]');
    await expect(preconnects).toHaveCount(2);

    const preconnectHrefs = await preconnects.evaluateAll(links => links.map(l => l.href));
    expect(preconnectHrefs).toContain('https://fonts.googleapis.com/');
    expect(preconnectHrefs).toContain('https://fonts.gstatic.com/');

    // 3. Check for font stylesheet link
    const fontLink = page.locator('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
    await expect(fontLink).toHaveCount(1);

    // 4. Check for preload link for hero image
    const preloadLink = page.locator('link[rel="preload"][as="image"]');
    await expect(preloadLink).toHaveCount(1);
    await expect(preloadLink).toHaveAttribute('fetchpriority', 'high');

    // 5. Check hero image attributes
    const heroImg = page.locator('img.hero-img');
    await expect(heroImg).toHaveAttribute('fetchpriority', 'high');
    await expect(heroImg).toHaveAttribute('width', '200');
    await expect(heroImg).toHaveAttribute('height', '200');
  });
});
