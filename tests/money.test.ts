import { describe, expect, it } from "vitest";
import { computeTotals, couponDiscount, formatIDR, type CouponLike, type TotalsInputItem } from "@/lib/money";

const items: TotalsInputItem[] = [
  { productId: "p1", categoryId: "c1", price: 249000 },
  { productId: "p2", categoryId: "c2", price: 149000 },
];

const percentAll: CouponLike = {
  type: "percent",
  value: 25,
  scope: "all",
  productId: null,
  categoryId: null,
};

describe("formatIDR", () => {
  it("formats integer rupiah with Indonesian separators", () => {
    expect(formatIDR(249000)).toBe("Rp249.000");
    expect(formatIDR(0)).toBe("Rp0");
    expect(formatIDR(null)).toBe("Rp0");
  });
});

describe("couponDiscount", () => {
  it("applies a percent coupon to the whole subtotal", () => {
    expect(couponDiscount(398000, percentAll, items)).toBe(99500);
  });

  it("caps a fixed coupon at subtotal and eligible base", () => {
    const fixed: CouponLike = { ...percentAll, type: "fixed", value: 500000 };
    expect(couponDiscount(398000, fixed, items)).toBe(398000);
  });

  it("limits a product coupon to the eligible line", () => {
    const productCoupon: CouponLike = {
      type: "percent",
      value: 50,
      scope: "product",
      productId: "p2",
      categoryId: null,
    };
    expect(couponDiscount(398000, productCoupon, items)).toBe(74500);
  });

  it("limits a category coupon to matching items only", () => {
    const categoryCoupon: CouponLike = {
      type: "fixed",
      value: 100000,
      scope: "category",
      productId: null,
      categoryId: "c1",
    };
    expect(couponDiscount(398000, categoryCoupon, items)).toBe(100000);
  });

  it("returns zero for a coupon that matches nothing", () => {
    const unrelated: CouponLike = {
      type: "percent",
      value: 25,
      scope: "product",
      productId: "nope",
      categoryId: null,
    };
    expect(couponDiscount(398000, unrelated, items)).toBe(0);
  });
});

describe("computeTotals", () => {
  it("computes subtotal, discount, total and per-item allocation", () => {
    const totals = computeTotals(items, percentAll);
    expect(totals.subtotal).toBe(398000);
    expect(totals.discountTotal).toBe(99500);
    expect(totals.total).toBe(298500);
    const allocated = Object.values(totals.itemDiscounts).reduce((sum, value) => sum + value, 0);
    expect(allocated).toBe(totals.discountTotal);
    expect(totals.itemDiscounts.p1).toBe(62250);
  });

  it("never produces a negative total", () => {
    const huge: CouponLike = { ...percentAll, type: "fixed", value: 10_000_000 };
    const totals = computeTotals(items, huge);
    expect(totals.total).toBe(0);
    expect(totals.discountTotal).toBe(398000);
  });

  it("handles an empty cart", () => {
    const totals = computeTotals([], percentAll);
    expect(totals).toEqual({ subtotal: 0, discountTotal: 0, total: 0, itemDiscounts: {} });
  });
});
