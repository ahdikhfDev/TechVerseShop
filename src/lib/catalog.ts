import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export const productCardInclude = {
  category: true,
  prices: { where: { currency: "IDR", isActive: true }, take: 1 },
  tags: { include: { tag: true } },
} satisfies Prisma.ProductInclude;

export type ProductCard = Prisma.ProductGetPayload<{ include: typeof productCardInclude }>;

export const productDetailInclude = {
  category: true,
  prices: { where: { currency: "IDR", isActive: true }, take: 1 },
  tags: { include: { tag: true } },
  media: { orderBy: { sortOrder: "asc" } },
  faqs: { orderBy: { sortOrder: "asc" } },
  releases: {
    where: { status: "active" },
    orderBy: { createdAt: "desc" },
    include: { files: { orderBy: { sortOrder: "asc" } } },
  },
  modules: {
    orderBy: { sortOrder: "asc" },
    include: {
      lessons: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          slug: true,
          title: true,
          durationSeconds: true,
          isPreview: true,
          sortOrder: true,
        },
      },
    },
  },
  bundleItems: {
    orderBy: { sortOrder: "asc" },
    include: {
      includedProduct: {
        include: {
          category: true,
          prices: { where: { currency: "IDR", isActive: true }, take: 1 },
        },
      },
    },
  },
} satisfies Prisma.ProductInclude;

export type ProductDetail = Prisma.ProductGetPayload<{ include: typeof productDetailInclude }>;

export function priceOfProduct(product: {
  prices: Array<{ amount: number; compareAtAmount: number | null }>;
}): { price: number; compareAt: number | null } {
  const price = product.prices[0];
  return { price: price?.amount ?? 0, compareAt: price?.compareAtAmount ?? null };
}

export type SortKey = "populer" | "terbaru" | "harga-asc" | "harga-desc";

export interface CatalogQuery {
  q?: string;
  category?: string;
  kind?: string;
  min?: number;
  max?: number;
  sort?: SortKey;
  page?: number;
  limit?: number;
}

function orderForSort(sort: SortKey): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "terbaru":
      return [{ publishedAt: "desc" }, { createdAt: "desc" }];
    default:
      return [{ salesCount: "desc" }, { publishedAt: "desc" }];
  }
}

const KINDS = ["template", "preset", "ebook", "course", "software", "bundle"] as const;

export function normalizeKind(kind?: string): string | undefined {
  return kind && (KINDS as readonly string[]).includes(kind) ? kind : undefined;
}

export async function searchProducts(query: CatalogQuery) {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(48, Math.max(1, query.limit ?? 12));

  const where: Prisma.ProductWhereInput = { status: "published" };
  if (query.category) where.category = { slug: query.category };
  const kind = normalizeKind(query.kind);
  if (kind) where.kind = kind as Prisma.ProductWhereInput["kind"];
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { shortDescription: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { tags: { some: { tag: { name: { contains: q, mode: "insensitive" } } } } },
    ];
  }
  if (query.min !== undefined || query.max !== undefined) {
    where.prices = {
      some: {
        currency: "IDR",
        isActive: true,
        amount: {
          ...(query.min !== undefined ? { gte: query.min } : {}),
          ...(query.max !== undefined ? { lte: query.max } : {}),
        },
      },
    };
  }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: productCardInclude,
      orderBy: orderForSort(query.sort ?? "populer"),
      ...(query.sort === "harga-asc" || query.sort === "harga-desc" ? {} : { skip: (page - 1) * limit }),
      take: query.sort === "harga-asc" || query.sort === "harga-desc" ? 200 : limit,
    }),
  ]);

  let rows = products;
  if (query.sort === "harga-asc" || query.sort === "harga-desc") {
    rows = [...products].sort((a, b) => {
      const pa = a.prices[0]?.amount ?? 0;
      const pb = b.prices[0]?.amount ?? 0;
      return query.sort === "harga-asc" ? pa - pb : pb - pa;
    });
    rows = rows.slice((page - 1) * limit, page * limit);
  }

  return {
    products: rows,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getFeaturedProducts(limit = 8): Promise<ProductCard[]> {
  return prisma.product.findMany({
    where: { status: "published" },
    include: productCardInclude,
    orderBy: [{ featured: "desc" }, { salesCount: "desc" }, { publishedAt: "desc" }],
    take: limit,
  });
}

export async function getTrendingProducts(limit = 8): Promise<ProductCard[]> {
  return prisma.product.findMany({
    where: { status: "published" },
    include: productCardInclude,
    orderBy: [{ salesCount: "desc" }, { publishedAt: "desc" }],
    take: limit,
  });
}

export async function getNewProducts(limit = 4): Promise<ProductCard[]> {
  return prisma.product.findMany({
    where: { status: "published" },
    include: productCardInclude,
    orderBy: [{ publishedAt: "desc" }],
    take: limit,
  });
}

export async function getCategories() {
  const categories = await prisma.productCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { status: "published" } } } } },
  });
  return categories;
}

export async function getCategoryBySlug(slug: string) {
  return prisma.productCategory.findUnique({
    where: { slug },
    include: { _count: { select: { products: { where: { status: "published" } } } } },
  });
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  return prisma.product.findUnique({
    where: { slug },
    include: productDetailInclude,
  });
}

export async function getRelatedProducts(
  productId: string,
  categoryId: string,
  limit = 4,
): Promise<ProductCard[]> {
  return prisma.product.findMany({
    where: { status: "published", categoryId, id: { not: productId } },
    include: productCardInclude,
    orderBy: { salesCount: "desc" },
    take: limit,
  });
}

export async function getCollections() {
  return prisma.collection.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { products: true } },
    },
  });
}

export async function getCollectionBySlug(slug: string) {
  return prisma.collection.findUnique({
    where: { slug },
    include: {
      products: {
        orderBy: { sortOrder: "asc" },
        include: {
          product: {
            include: productCardInclude,
          },
        },
      },
    },
  });
}

export async function getBanners() {
  return prisma.banner.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getPlans() {
  return prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { price: "asc" },
  });
}

export async function getPlanBySlug(slug: string) {
  return prisma.subscriptionPlan.findUnique({ where: { slug } });
}

export async function getStorefrontStats() {
  const [products, customers, salesAgg, categories] = await Promise.all([
    prisma.product.count({ where: { status: "published" } }),
    prisma.user.count({ where: { role: "customer" } }),
    prisma.order.aggregate({
      where: { status: { in: ["fulfilled", "partially_refunded", "refunded"] } },
      _sum: { total: true },
      _count: { _all: true },
    }),
    prisma.productCategory.count({ where: { isActive: true } }),
  ]);
  return {
    products,
    customers,
    orders: salesAgg._count._all,
    categories,
  };
}
