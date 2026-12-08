const formatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** IDR has exponent 0; amounts are integer rupiah. */
export function formatIDR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "Rp0";
  return `Rp${formatter.format(Math.round(amount))}`;
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(".0", "")} jt`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(".0", "")} rb`;
  return String(value);
}

export interface TotalsInputItem {
  productId: string;
  categoryId: string;
  price: number;
}

export interface CouponLike {
  type: "percent" | "fixed";
  value: number;
  scope: "all" | "product" | "category";
  productId: string | null;
  categoryId: string | null;
}

export interface Totals {
  subtotal: number;
  discountTotal: number;
  total: number;
  itemDiscounts: Record<string, number>;
}

export function couponDiscount(
  subtotal: number,
  coupon: CouponLike,
  items: TotalsInputItem[],
): number {
  const eligible = items.filter(
    (item) =>
      coupon.scope === "all" ||
      (coupon.scope === "product" && item.productId === coupon.productId) ||
      (coupon.scope === "category" && item.categoryId === coupon.categoryId),
  );
  const base = eligible.reduce((sum, item) => sum + item.price, 0);
  if (base <= 0) return 0;
  const raw = coupon.type === "percent" ? Math.floor((base * coupon.value) / 100) : coupon.value;
  return Math.min(subtotal, base, Math.max(0, raw));
}

export function computeTotals(
  items: TotalsInputItem[],
  coupon: CouponLike | null,
): Totals {
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const discountTotal = coupon ? couponDiscount(subtotal, coupon, items) : 0;
  const total = Math.max(0, subtotal - discountTotal);

  const itemDiscounts: Record<string, number> = {};
  if (discountTotal > 0 && subtotal > 0) {
    let allocated = 0;
    items.forEach((item, index) => {
      const isLast = index === items.length - 1;
      const share = isLast
        ? discountTotal - allocated
        : Math.floor((discountTotal * item.price) / subtotal);
      itemDiscounts[item.productId] = share;
      allocated += share;
    });
  }

  return { subtotal, discountTotal, total, itemDiscounts };
}

export function formatDiscount(amount: number, subtotal: number): string {
  if (!amount) return "";
  const percent = subtotal > 0 ? Math.round((amount / subtotal) * 100) : 0;
  return `-${formatIDR(amount)}${percent > 0 ? ` (${percent}%)` : ""}`;
}
