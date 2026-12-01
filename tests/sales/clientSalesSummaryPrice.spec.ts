import "dotenv/config";
import { test, expect } from "@playwright/test";
import { Pool } from "pg";

test("summary falls back to the product price for items without a stored unit price", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("username").fill("admin");
  await page.getByTestId("password").fill("admin");
  await page.getByTestId("loginBtn").click();
  await expect(page).toHaveURL("/");

  const products = (await (await page.request.get("/api/products")).json()) as Array<{
    id: string;
    unitPrice: number;
  }>;
  const pricedProduct = products.find((product) => product.unitPrice > 0);
  test.skip(!pricedProduct, "Needs at least one product with a price");

  const clientName = `Cliente Precio E2E ${Date.now()}`;
  const createResponse = await page.request.post("/api/sales", {
    data: { date: new Date().toISOString(), clientName },
  });
  const saleId = (await createResponse.json()).id as string;

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await page.request.patch(`/api/sales/${saleId}`, {
      data: { items: [{ productId: pricedProduct!.id, quantity: 2 }] },
    });
    // Simulate an item created before the unitPrice column existed
    await pool.query(`UPDATE "SaleItem" SET "unitPrice" = NULL WHERE "saleId" = $1`, [saleId]);

    const summaryResponse = await page.request.get(
      `/api/clients/sales?name=${encodeURIComponent(clientName)}&limit=5`
    );
    const summary = await summaryResponse.json();

    expect(summary).toHaveLength(1);
    expect(summary[0].items[0].unitPrice).toBe(pricedProduct!.unitPrice);
    expect(summary[0].totalAmount).toBe(2 * pricedProduct!.unitPrice);
  } finally {
    await page.request.delete(`/api/sales/${saleId}`);
    await pool.end();
  }
});
