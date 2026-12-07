import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

// This creates a test customer in the local development database.
const base = "http://localhost:3173";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3173"], {
  stdio: "inherit", windowsHide: true,
});
let cookie = "";

async function request(path, body) {
  return fetch(base + path, {
    redirect: "manual",
    method: body ? "POST" : "GET",
    headers: { Cookie: cookie, ...(body && { "Content-Type": "application/json" }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
}

try {
  let catalog;
  for (let attempt = 0; attempt < 25; attempt += 1) {
    try { catalog = await request("/api/catalog"); break; } catch { await wait(500); }
  }
  assert.equal(catalog?.status, 200);
  const { products } = await catalog.json();
  assert.equal(products.length, 20);
  const product = products.find(watch => watch.stock >= 2);
  assert.ok(product, "The two-unit cart test requires a watch with at least two units available.");
  for (const route of ["/", "/shop", "/search?q=watch", "/collections/automatic", "/watches/" + product.slug, "/cart", "/wishlist", "/checkout", "/about", "/contact", "/policies/shipping"]) {
    assert.equal((await request(route)).status, 200, route);
  }
  assert.equal((await request("/api/admin/products")).status, 401);
  const credentials = { name: "Local Smoke Test", email: randomUUID() + "@example.com", password: randomUUID() + "Aa!1" };
  const registration = await request("/api/auth/sign-up", credentials);
  assert.equal(registration.status, 201);
  cookie = registration.headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/api/admin/products")).status, 403);
  const add = await request("/api/cart", { productId: product.id, quantity: 2 });
  assert.equal(add.status, 200);
  assert.equal((await (await request("/api/cart")).json()).items[0].quantity, 2);
  const save = await request("/api/wishlist", { productId: product.id, saved: true });
  assert.equal(save.status, 200);
  assert.equal((await (await request("/api/wishlist")).json()).products[0].id, product.id);
  assert.equal((await request("/account/orders")).status, 200);
  assert.equal((await request("/api/auth/logout", {})).status, 200);
  console.info("Passed catalog, storefront routes, signup, saved cart, wishlist, order history, admin authorization, and logout.");
  if (process.env.HOROLOGY_TEST_BROWSER) {
    await mkdir(".qa", { recursive: true });
    const browser = await chromium.launch({ executablePath: process.env.HOROLOGY_TEST_BROWSER });
    try {
      for (const width of [1440, 768, 718, 390]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(base, { waitUntil: "networkidle" });
        await page.locator("h1").waitFor();
        assert.match(await page.locator("h1").innerText(), /timeless/i);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "Horizontal overflow at " + width);
        await page.getByRole("button", { name: /open bag/i }).click();
        await page.getByRole("dialog", { name: "Shopping bag" }).waitFor();
        await page.getByRole("button", { name: "Close bag" }).click();
        await page.screenshot({ path: ".qa/home-" + width + ".png" });
        if (width === 718) {
          const explore = page.getByRole("link", { name: "Explore collection", exact: true });
          assert.equal(await explore.evaluate(link => getComputedStyle(link).borderRadius), "999px");
          await explore.click();
          await page.waitForURL("**/shop");
          await page.goBack();
          await page.getByRole("link", { name: "Discover our craft", exact: true }).first().click();
          await page.waitForURL("**/about");
        }
        assert.deepEqual(errors, []);
        await page.close();
      }
      console.info("Passed desktop, tablet, and mobile browser checks.");
    } finally {
      await browser.close();
    }
  }
} finally {
  server.kill();
}
