
import { test, expect } from '@playwright/test';

test('button functionality', async ({ page }) => {
  await page.goto('http://localhost:3000');

  // Wait for the page to load and the script to execute
  await page.waitForSelector('.mode-btn.active');

  // Test the mode buttons
  const manualModeButton = page.locator('button[data-mode="manual"]');
  await manualModeButton.click();
  await expect(manualModeButton).toHaveClass(/active/);

  // Test the creativity cards
  const creativeCard = page.locator('.creativity-card[data-creativity="creative"]');
  await creativeCard.click();
  await expect(creativeCard).toHaveClass(/selected/);

  // Test the slider
  const slider = page.locator('#hero-count-slider');
  await slider.fill('50');
  const selectedCount = page.locator('#selected-count');
  await expect(selectedCount).toHaveText('50 Héros');
});
