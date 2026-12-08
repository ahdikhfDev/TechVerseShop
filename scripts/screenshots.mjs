import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3001";
const OUT = "docs/screenshots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];

async function makePage(context) {
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") {
      const text = message.text();
      if (!text.includes("favicon") && !text.includes("Download the React DevTools")) {
        errors.push(`console: ${text}`);
      }
    }
  });
  page.setDefaultTimeout(90_000);
  return page;
}

async function shot(page, name, options = {}) {
  await page.evaluate(() => {
    document.querySelectorAll("[data-sonner-toast]").forEach((element) => element.remove());
  }).catch(() => undefined);
  await page.screenshot({ path: `${OUT}/${name}.png`, ...options });
  console.log(`saved ${name}.png`);
}

const desktop = await browser.newContext({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 1 });
const store = await makePage(desktop);

await store.goto(`${BASE}/`, { waitUntil: "networkidle" });
await shot(store, "home");
await shot(store, "home-full", { fullPage: true });

await store.goto(`${BASE}/produk`, { waitUntil: "networkidle" });
await shot(store, "catalog");

await store.goto(`${BASE}/produk/aurora-ui-kit`, { waitUntil: "networkidle" });
await shot(store, "product");
await shot(store, "product-full", { fullPage: true });

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const mobilePage = await makePage(mobile);
await mobilePage.goto(`${BASE}/`, { waitUntil: "networkidle" });
await shot(mobilePage, "mobile-home");
await mobile.close();

// Guest purchase flow.
const guestContext = await browser.newContext({ viewport: { width: 1440, height: 980 } });
const guest = await makePage(guestContext);
await guest.goto(`${BASE}/produk/aurora-ui-kit`, { waitUntil: "networkidle" });
await Promise.all([
  guest.waitForResponse((response) => response.url().endsWith("/api/cart") && response.request().method() === "POST", { timeout: 60_000 }),
  guest.getByRole("button", { name: /tambah ke keranjang/i }).first().click(),
]);
await guest.waitForTimeout(1200);
await guest.goto(`${BASE}/keranjang`, { waitUntil: "networkidle" });
await guest.getByPlaceholder(/kode kupon/i).fill("LAUNCH25");
await Promise.all([
  guest.waitForResponse((response) => response.url().includes("/api/cart/coupon") && response.request().method() === "POST", { timeout: 60_000 }),
  guest.getByRole("button", { name: "Pakai", exact: true }).click(),
]);
await guest.waitForTimeout(1200);
await shot(guest, "cart");

await guest.getByRole("link", { name: /lanjut ke checkout/i }).click();
await guest.waitForURL("**/checkout", { timeout: 60_000 });
await guest.waitForLoadState("networkidle");
await guest.locator("#name").fill("Rani Demo");
await guest.locator("#email").fill(`demo.${Date.now()}@techverse.local`);
await guest.locator("#phone").fill("081234567890");
await guest.getByLabel(/Saya setuju/i).check();
await shot(guest, "checkout");
await guest.getByRole("button", { name: /bayar rp/i }).click();
await guest.waitForURL("**/order/**", { timeout: 60_000 });
await guest.waitForLoadState("networkidle");
await shot(guest, "order-pending");

await guest.getByRole("button", { name: /simulasikan pembayaran/i }).click();
await guest.getByText("Akses & unduhan").waitFor({ timeout: 60_000 });
await guest.waitForTimeout(1200);
await shot(guest, "order-fulfilled");
await shot(guest, "order-fulfilled-full", { fullPage: true });

// Download landing page via popup.
try {
  const popupPromise = guestContext.waitForEvent("page", { timeout: 30_000 });
  await guest.getByRole("button", { name: "Unduh", exact: true }).first().click();
  const popup = await popupPromise;
  await popup.waitForLoadState("networkidle");
  await shot(popup, "download");
  await popup.close();
} catch (error) {
  errors.push(`download popup: ${error.message}`);
}

// Customer library.
const customerContext = await browser.newContext({ viewport: { width: 1440, height: 980 } });
const customer = await makePage(customerContext);
await customer.goto(`${BASE}/masuk`, { waitUntil: "networkidle" });
await customer.getByRole("button", { name: "Customer", exact: true }).click();
await customer.getByRole("button", { name: "Masuk", exact: true }).click();
await customer.waitForURL("**/library", { timeout: 60_000 });
await customer.waitForLoadState("networkidle");
await shot(customer, "library");
await shot(customer, "library-full", { fullPage: true });

await customer.goto(`${BASE}/all-access`, { waitUntil: "networkidle" });
await shot(customer, "all-access");

await customer.goto(`${BASE}/lisensi`, { waitUntil: "networkidle" });
await shot(customer, "license");

// Admin.
const adminContext = await browser.newContext({ viewport: { width: 1440, height: 980 } });
const admin = await makePage(adminContext);
await admin.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
await admin.getByRole("button", { name: "Masuk", exact: true }).click();
await admin.waitForURL("**/admin", { timeout: 60_000 });
await admin.waitForLoadState("networkidle");
await shot(admin, "admin-dashboard");

await admin.goto(`${BASE}/admin/produk`, { waitUntil: "networkidle" });
await shot(admin, "admin-products");

await admin.goto(`${BASE}/admin/pesanan`, { waitUntil: "networkidle" });
await shot(admin, "admin-orders");

await admin.goto(`${BASE}/admin/laporan?days=30`, { waitUntil: "networkidle" });
await shot(admin, "admin-reports");

await admin.goto(`${BASE}/admin/produk/baru`, { waitUntil: "networkidle" });
await shot(admin, "admin-product-editor");

await adminContext.close();
await customerContext.close();
await guestContext.close();
await desktop.close();
await browser.close();

if (errors.length) {
  const relevant = errors.filter(
    (error) =>
      !error.includes("hydrated but some attributes") &&
      !error.includes("Hydration failed because the server rendered"),
  );
  if (relevant.length) {
    console.log("\nBrowser issues:");
    for (const error of relevant) console.log(`- ${error}`);
    process.exitCode = 1;
  } else {
    console.log("\nOnly known dev-mode hydration noise (Chrome autofill caret style).");
  }
} else {
  console.log("\nNo browser errors.");
}
