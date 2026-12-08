import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3001";
const browser = await chromium.launch();
const failures = [];
const notes = [];

function check(condition, message) {
  if (condition) notes.push(`ok: ${message}`);
  else failures.push(`FAIL: ${message}`);
}

async function context() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90_000);
  page.on("pageerror", (error) => failures.push(`pageerror: ${error.message}`));
  return { ctx, page };
}

// Customer: course progress + license verification.
{
  const { ctx, page } = await context();
  await page.goto(`${BASE}/masuk`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Customer", exact: true }).click();
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.waitForURL("**/library", { timeout: 60_000 });

  await page.goto(`${BASE}/library/design-system-course`, { waitUntil: "networkidle" });
  check((await page.getByText("Kurikulum").count()) > 0, "course player renders curriculum");
  const toggle = page.getByRole("button", { name: /tandai selesai|^selesai$/i }).first();
  await Promise.all([
    page.waitForResponse((response) => response.url().endsWith("/api/lesson-progress") && response.request().method() === "POST", { timeout: 90_000 }),
    toggle.click(),
  ]);
  await page.waitForTimeout(1200);
  check((await page.getByText(/ditandai selesai|tanda selesai dihapus/i).count()) > 0, "lesson progress mutation works");
  await page.evaluate(() => document.querySelectorAll("[data-sonner-toast]").forEach((el) => el.remove()));
  await page.screenshot({ path: "docs/screenshots/course.png" });

  await page.goto(`${BASE}/lisensi`, { waitUntil: "networkidle" });
  await page.selectOption("#product", "nextjs-saas-starter");
  await page.locator("#key").fill("TV-DEMO-01KM-4QXR-8T1A");
  await page.locator("#instance").fill("demo-macbook");
  await page.getByRole("button", { name: /verifikasi lisensi/i }).click();
  await page.getByText("Lisensi valid", { exact: true }).waitFor({ timeout: 30_000 });
  check(true, "license verification returns valid");
  await page.evaluate(() => document.querySelectorAll("[data-sonner-toast]").forEach((el) => el.remove()));
  await page.screenshot({ path: "docs/screenshots/license-result.png" });
  await ctx.close();
}

// Admin: edit product (no-op save) and view refunds.
{
  const { ctx, page } = await context();
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.waitForURL("**/admin", { timeout: 60_000 });

  await page.goto(`${BASE}/admin/produk`, { waitUntil: "networkidle" });
  const editLink = page.getByRole("link", { name: "Edit", exact: true }).first();
  await editLink.click();
  await page.waitForURL(/\/admin\/produk\/[^/]+$/, { timeout: 60_000 });
  await page.waitForLoadState("networkidle");
  const title = await page.locator("#title").inputValue();
  check(title.length > 0, "product editor loads title");
  await Promise.all([
    page.waitForResponse((response) => response.request().method() === "POST" && response.url().includes("/admin/produk/"), { timeout: 60_000 }),
    page.getByRole("button", { name: /simpan produk/i }).click(),
  ]);
  await page.getByText("Produk disimpan", { exact: false }).waitFor({ timeout: 60_000 });
  check(true, "admin product save action works");

  await page.goto(`${BASE}/admin/refund`, { waitUntil: "networkidle" });
  check((await page.getByText("TV-DEMO-0008").count()) > 0, "refund seed visible in admin");
  await ctx.close();
}

// Guest subscription checkout requires login -> redirect to masuk.
{
  const { ctx, page } = await context();
  await page.goto(`${BASE}/all-access`, { waitUntil: "networkidle" });
  const loginLink = page.getByRole("link", { name: /masuk untuk berlangganan/i }).first();
  check((await loginLink.count()) > 0, "all-access asks guests to sign in");
  await ctx.close();
}

await browser.close();

for (const note of notes) console.log(note);
for (const failure of failures) console.log(failure);
console.log(`\n${notes.length} passed, ${failures.length} failed`);
if (failures.length) process.exitCode = 1;
