import {test,expect} from "@playwright/test";

test("Payment availability never exposes credentials", async({request})=>{
 const config=await request.get("/api/services/payment");
 expect(config.status()).toBe(200);
 expect(await config.json()).toEqual({enabled:expect.any(Boolean)});
 const res=await request.post("/api/services/payment",{data:{id:"00000000-0000-4000-8000-000000000001",action:"checkout",locale:"tr"}});
 expect([401,503]).toContain(res.status());
});
test("Sign-in prompt preserves the entered booking",async({page})=>{
 await page.route("**/api/services?kind=guides",route=>route.fulfill({json:{demo:false,items:[{kind:"guides",id:"00000000-0000-4000-8000-000000000001",name:"Fixture",city:"Bishkek",description:"Walking tour",languages:["tr"],seats:null,hourly_kgs:500,daily_kgs:3000}]}}));
 await page.goto("/tr/guides");
 const card=page.getByRole("article").filter({hasText:"Fixture"});
 await card.locator("summary").first().click();
 await card.locator("select").selectOption("hour");
 await card.getByRole("spinbutton").fill("2");
 await expect(card.locator("output")).toHaveText("1000 KGS");
 await card.locator("input[name=start]").fill("2099-02-01T09:00");
 await card.locator("input[name=contact]").fill("+996555000000");
 await card.locator("form button[type=submit],form button:not([type])").last().click();
 await expect(card.getByText("Önce giriş yapın")).toBeVisible();
 await expect(card.locator("input[name=start]")).toHaveValue("2099-02-01T09:00");
});
