import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { canAccessProduct, hasEntitlement, getLibrary } from "@/lib/access";
import { findValidCoupon } from "@/lib/coupon";
import { verifyLicense } from "@/lib/commerce/licenses";

const run = process.env.RUN_DB_TESTS === "1";

describe.skipIf(!run)("database integration (seed data)", () => {
  it("grants permanent entitlement to the demo customer", async () => {
    const user = await prisma.user.findUnique({ where: { email: "customer@techverse.local" } });
    const product = await prisma.product.findUnique({ where: { slug: "aurora-ui-kit" } });
    expect(user && product).toBeTruthy();
    const allowed = await hasEntitlement({ userId: user!.id, email: user!.email }, product!.id);
    expect(allowed).toBe(true);
  });

  it("allows subscription access for included products", async () => {
    const user = await prisma.user.findUnique({ where: { email: "customer@techverse.local" } });
    const product = await prisma.product.findUnique({ where: { slug: "sql-interview-ebook" } });
    expect(user && product).toBeTruthy();
    const allowed = await canAccessProduct(
      { userId: user!.id, email: user!.email },
      { id: product!.id, includedInSubscription: product!.includedInSubscription },
    );
    expect(allowed).toBe(true);
  });

  it("builds the library with entitlements and license keys", async () => {
    const user = await prisma.user.findUnique({ where: { email: "customer@techverse.local" } });
    const library = await getLibrary(user!.id);
    expect(library.entitlements.length).toBeGreaterThan(0);
    expect(library.subscription?.plan.slug).toBe("all-access-monthly");
  });

  it("validates the seeded LAUNCH25 coupon", async () => {
    const items = [
      { productId: "p1", categoryId: "c1", price: 249000, title: "Aurora" },
      { productId: "p2", categoryId: "c2", price: 149000, title: "Icon Forge" },
    ];
    const coupon = await findValidCoupon("LAUNCH25", items);
    expect(coupon?.type).toBe("percent");
    expect(coupon?.value).toBe(25);
  });

  it("verifies the demo license for the same instance without extra activation", async () => {
    const before = await prisma.licenseKey.findFirst({
      where: { product: { slug: "nextjs-saas-starter" } },
    });
    expect(before).toBeTruthy();
    const result = await verifyLicense({
      productSlug: "nextjs-saas-starter",
      key: before!.key,
      instanceId: "demo-macbook",
    });
    expect(result.valid).toBe(true);
    expect(result.activationsUsed).toBe(before!.activationsUsed);
  });
});
