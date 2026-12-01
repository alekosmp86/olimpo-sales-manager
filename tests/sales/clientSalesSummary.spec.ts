import { test, expect, type Page } from "@playwright/test";

const doLogin = async ({ page }: { page: Page }) => {
  await page.goto("/login");
  await page.getByTestId("username").fill("admin");
  await page.getByTestId("password").fill("admin");
  await page.getByTestId("loginBtn").click();
  await expect(page).toHaveURL("/");
};

const mockedSales = [
  {
    id: "sale-1",
    date: "2026-06-23T00:00:00.000Z",
    items: [{ productName: "Ozempic", dimensionLabel: "2.5mg", quantity: 2, unitPrice: 100 }],
    totalAmount: 200,
  },
];


test.describe("Client sales summary", () => {
  let createdSaleId: string;
  let testClientName: string;

  test.beforeEach(async ({ page }, testInfo) => {
    testClientName = `Cliente Resumen E2E ${testInfo.parallelIndex}-${Date.now()}`;
    await page.route("**/api/clients/sales**", async (route) => {
      await route.fulfill({ json: mockedSales });
    });
    await doLogin({ page });

    const response = await page.request.post("/api/sales", {
      data: { date: new Date().toISOString(), clientName: testClientName },
    });
    expect(response.ok()).toBeTruthy();
    createdSaleId = (await response.json()).id;
    await page.reload();
  });

  test.afterEach(async ({ page }) => {
    await page.request.delete(`/api/sales/${createdSaleId}`);
  });

  test("opens the summary from the client cell, changes the limit and closes it", async ({ page }) => {
    const clientInput = page.locator(`input[value="${testClientName}"]`);
    await expect(clientInput).toBeVisible();

    await clientInput.hover();
    await clientInput.locator("xpath=..").getByLabel("Ver ventas recientes").click();

    const list = page.getByTestId("client-sales-list");
    await expect(list).toBeVisible();
    await expect(list.getByText("Ozempic 2.5mg")).toBeVisible();

    const requestWithLimit = page.waitForRequest((request) => request.url().includes("limit=10"));
    await page.getByRole("dialog").getByRole("button", { name: /Últimas 5/ }).click();
    await page.getByText("Últimas 10").click();
    await requestWithLimit;

    await page.getByLabel("Cerrar").click();
    await expect(list).toBeHidden();
  });

  test("fits a mobile viewport as a bottom sheet", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const clientInput = page.locator(`input[value="${testClientName}"]`);
    await expect(clientInput).toBeVisible();
    await clientInput.locator("xpath=..").getByLabel("Ver ventas recientes").click();

    const sheet = page.getByRole("dialog").locator("> div");
    await expect(sheet).toBeVisible();
    // Wait for the slide-up animation to settle before measuring
    await expect
      .poll(async () => {
        const box = await sheet.boundingBox();
        return box ? Math.round(box.y + box.height) : null;
      })
      .toBe(667);
    const box = await sheet.boundingBox();
    expect(box!.x).toBe(0);
    expect(box!.width).toBe(375);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});
