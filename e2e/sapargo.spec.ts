import { expect, test } from '@playwright/test';

for (const path of ['/en', '/tr/tours', '/ar/stays']) {
  test(`layout and help on ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    const launcher = page.getByTestId('ai-help-launcher');
    await expect(launcher).toBeInViewport({ ratio: 1 });
    const overflow = () => page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    await expect.poll(overflow).toBe(0);
    await launcher.click();
    const close = page.getByRole('button', { name: 'Close chat', exact: true });
    await expect(close).toBeInViewport({ ratio: 1 });
    await expect.poll(overflow).toBe(0);
    await close.click();
    await expect(close).toBeHidden();
  });
}
