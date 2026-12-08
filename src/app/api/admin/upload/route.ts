import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/db";
import { newId, sanitizeFilename } from "@/lib/ids";
import { putObject } from "@/lib/storage";

const MAX_BYTES = 500 * 1024 * 1024;
const ALLOWED = new Set(["zip", "pdf", "png", "jpg", "jpeg", "webp", "svg", "mp4", "txt", "md"]);

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    if (session.user.role !== "admin" && session.user.role !== "support") {
      throw new AppError("FORBIDDEN");
    }

    const form = await req.formData();
    const productId = String(form.get("productId") ?? "");
    const label = String(form.get("label") ?? "").slice(0, 160);
    const version = String(form.get("version") ?? "").trim().slice(0, 20);
    const isDefault = String(form.get("isDefault") ?? "true") === "true";
    const file = form.get("file");

    if (!productId || !(file instanceof File)) {
      throw new AppError("VALIDATION_ERROR", { message: "Produk dan file wajib diisi." });
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      throw new AppError("FILE_UPLOAD_INVALID", { message: "Ukuran file maksimal 500MB." });
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED.has(ext)) {
      throw new AppError("FILE_UPLOAD_INVALID", {
        message: "Format file tidak didukung. Gunakan zip, pdf, gambar, atau mp4.",
      });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new AppError("NOT_FOUND");

    const releaseVersion = version || product.version;
    const key = `products/${product.slug}/${newId()}-${sanitizeFilename(file.name)}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await putObject(
      key,
      buffer,
      file.type || (ext === "zip" ? "application/zip" : "application/octet-stream"),
    );

    const release = await prisma.productRelease.upsert({
      where: { productId_version: { productId: product.id, version: releaseVersion } },
      create: {
        id: newId(),
        productId: product.id,
        version: releaseVersion,
        isDefault,
        status: "active",
      },
      update: {},
    });
    if (isDefault) {
      await prisma.productRelease.updateMany({
        where: { productId: product.id, id: { not: release.id } },
        data: { isDefault: false },
      });
    }
    const productFile = await prisma.productFile.create({
      data: {
        id: newId(),
        productId: product.id,
        releaseId: release.id,
        label: label || file.name,
        objectKey: stored.key,
        sizeBytes: BigInt(stored.sizeBytes),
        contentType: stored.contentType,
        checksumSha256: stored.checksumSha256,
        isPreview: false,
      },
    });

    return ok(
      {
        fileId: productFile.id,
        releaseId: release.id,
        objectKey: stored.key,
        sizeBytes: stored.sizeBytes,
        version: releaseVersion,
      },
      req,
    );
  } catch (error) {
    return fail(error, req);
  }
}
