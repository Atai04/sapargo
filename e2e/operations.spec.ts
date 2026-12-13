import { expect, test } from "@playwright/test";
test("signed-out visitors cannot change profiles or see reviews", async ({
  page,
}) => {
  await page.goto("/tr/trips");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.locator("input[name=full_name]")).toHaveCount(0);
  await page.goto("/admin?tab=companies");
  await expect(page.getByLabel("Karar gerekçesi")).toHaveCount(0);
});
test("dispatch and application notifications reject anonymous calls", async ({
  request,
}) => {
  expect((await request.get("/api/telegram/bookings")).status()).toBe(401);
  expect(
    (await request.post("/api/companies/register", { data: {} })).status(),
  ).toBe(401);
});
