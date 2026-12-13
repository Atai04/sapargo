import { expect, test } from "@playwright/test";

test("price range, party size and departure survive search and reload", async ({
  page,
}) => {
  const tours = [50, 100, 150, 100, 100].map((price, i) => ({
    id: String(i),
    title: "Route " + i,
    company_name: "Mountain",
    departure_city: "Bishkek",
    destination_slug: "ala-archa",
    departure_date: i === 3 ? "2029-12-31" : "2030-01-01",
    seats_left: i === 4 ? 1 : 4,
    total_seats: 4,
    price_per_person_usd: price,
    duration_days: 1,
    included_items: [],
    status: "published",
  }));
  await page.route("**/api/tours/feed*", (route) =>
    route.fulfill({ json: { tours } }),
  );
  await page.goto("/en");
  await page.locator('a[href="#discovery"]').first().click();
  const form = page.locator("#discovery form");
  await form.locator("[type=text]").fill("Ala Archa");
  await form.locator("[type=date]").fill("2030-01-01");
  await form.locator("[name=minPrice]").fill("100");
  await form.locator("[name=maxPrice]").fill("90");
  await expect(form.locator("button")).toBeDisabled();
  await form.locator("[name=maxPrice]").fill("100");
  await form.locator("button").click();
  await expect(page.getByText("Route 1", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Route 1", { exact: true })).toBeVisible();
  await expect(page.getByText(/^Route [0234]$/)).toHaveCount(0);
  await page
    .getByRole("button", { name: "Reset", exact: true })
    .first()
    .click();
  await expect(page.getByText(/^Route [0-4]$/)).toHaveCount(5);
  await expect(page).toHaveURL(/\/en\/tours$/);
});
test("localized canonical and alternates", async ({ page }) => {
  for (const path of ["/tr", "/ar/tours"]) {
    await page.goto(path);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      new RegExp(path + "$"),
    );
    await expect(page.locator("link[hreflang]")).toHaveCount(7);
  }
});
