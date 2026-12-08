import { readdirSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db";

export async function categoriesForAdmin() {
  return prisma.productCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
}

export async function coverOptions(): Promise<Array<{ url: string; name: string }>> {
  try {
    const dir = path.join(process.cwd(), "public", "covers");
    return readdirSync(dir)
      .filter((file) => file.endsWith(".svg") && !file.startsWith("collection-"))
      .sort()
      .map((file) => ({ url: `/covers/${file}`, name: file.replace(".svg", "") }));
  } catch {
    return [{ url: "/covers/aurora-ui-kit.svg", name: "aurora-ui-kit" }];
  }
}

export function collectionCoverOptions(): Array<{ url: string; name: string }> {
  try {
    const dir = path.join(process.cwd(), "public", "covers");
    return readdirSync(dir)
      .filter((file) => file.startsWith("collection-") && file.endsWith(".svg"))
      .sort()
      .map((file) => ({ url: `/covers/${file}`, name: file.replace(".svg", "") }));
  } catch {
    return [{ url: "/covers/collection-designer-starter.svg", name: "collection-designer-starter" }];
  }
}
