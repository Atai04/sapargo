import { test, expect } from "@playwright/test";

test("Turkish transport hub and inventory links", async ({ page }) => {
  await page.goto("/tr/transport");
  const hub = page.getByRole("navigation", { name: "Ulaşım", exact: true });
  await expect(hub.getByRole("link")).toHaveCount(4);
  await hub.getByText("Araç kiralama").click();
  await expect(page).toHaveURL(/\/tr\/car-rental$/);
  await expect(
    page.getByRole("heading", { name: "Araç kiralama", exact: true }),
  ).toBeVisible();
});

for (const [kind, query, price] of [
  ["guides", "Karakol", "2700"],
  ["car-rental", "Osh", "20400"],
] as const) {
  test(
    kind + " filters, quotes and protects sample listings",
    async ({ page }) => {
      await page.goto("/en/" + kind);
      const search = page.locator('input[type="search"][aria-label="Search"]');
      await search.last().fill(query);
      const article = page.locator("article").filter({ hasText: query });
      await expect(article).toHaveCount(1);
      await article.locator("summary").click();
      if (kind === "guides")
        await article.locator("select").selectOption("hour");
      await article.getByRole("spinbutton").fill("3");
      await expect(article.locator("output")).toHaveText(price + " KGS");
      await expect(article.locator('input[type="tel"]')).toHaveCount(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
    },
  );
}
test("request validation before persistence", async ({ request }) => {
  const path = "/api/services/request";
  const data = {
    service: "00000000-0000-4000-8000-000000000001",
    qty: 1,
    unit: "day",
    contact: "+996555123456",
    expected: 2000,
    start: "2099-01-01T09:00:00+06:00",
  };
  expect((await request.post(path, { data })).status()).toBe(401);
  expect(
    (
      await request.post(path, {
        data: { ...data, start: "2020-01-01T00:00:00Z" },
      })
    ).status(),
  ).toBe(400);
  expect((await request.get("/api/services?kind=unknown")).status()).toBe(400);
});

test("empty inventory leads to the localized company portal", async ({
  page,
}) => {
  await page.route("**/api/services?kind=guides", (route) =>
    route.fulfill({ json: { items: [], demo: false } }),
  );
  await page.goto("/tr/guides");
  await expect(page.getByText("Henüz yayımlanmış ilan yok.")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "İşletme olarak ilan ekle" }),
  ).toHaveAttribute("href", "/tr/company");
});
