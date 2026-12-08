import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, storageLocal } from "./env";
import { AppError } from "./errors";

const storageRoot = path.resolve(process.cwd(), env.LOCAL_STORAGE_DIR);

function safePath(key: string): string {
  const target = path.resolve(storageRoot, key);
  if (!target.startsWith(storageRoot + path.sep)) throw new AppError("FORBIDDEN");
  return target;
}

function r2Client(): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
}

export interface StoredObject {
  key: string;
  sizeBytes: number;
  contentType: string;
  checksumSha256: string;
}

export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<StoredObject> {
  const checksum = createHash("sha256").update(body).digest("hex");
  if (storageLocal) {
    const file = safePath(key);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, body);
    return { key, sizeBytes: body.byteLength, contentType, checksumSha256: checksum };
  }

  try {
    const client = r2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.R2_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
        Metadata: { checksum: checksum },
      }),
    );
    return { key, sizeBytes: body.byteLength, contentType, checksumSha256: checksum };
  } catch {
    throw new AppError("STORAGE_UNAVAILABLE");
  }
}

export async function headObject(key: string): Promise<StoredObject | null> {
  if (storageLocal) {
    const file = safePath(key);
    if (!existsSync(file)) return null;
    const stat = statSync(file);
    return {
      key,
      sizeBytes: stat.size,
      contentType: "application/octet-stream",
      checksumSha256: createHash("sha256").update(readFileSync(file)).digest("hex"),
    };
  }
  try {
    const client = r2Client();
    const result = await client.send(new HeadObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
    return {
      key,
      sizeBytes: Number(result.ContentLength ?? 0),
      contentType: result.ContentType ?? "application/octet-stream",
      checksumSha256: String(result.Metadata?.checksum ?? ""),
    };
  } catch {
    return null;
  }
}

export async function deleteObject(key: string): Promise<void> {
  if (storageLocal) {
    const file = safePath(key);
    if (existsSync(file)) unlinkSync(file);
    return;
  }
  try {
    await r2Client().send(new DeleteObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
  } catch {
    // Deleting an orphan object is best-effort.
  }
}

function localSignature(key: string, expires: number): string {
  return createHmac("sha256", env.SESSION_SECRET)
    .update(`${key}:${expires}`)
    .digest("base64url");
}

export function verifyLocalSignature(key: string, expires: number, signature: string): boolean {
  if (expires < Date.now()) return false;
  const expected = localSignature(key, expires);
  if (expected.length !== signature.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function localObjectPath(key: string): string {
  return safePath(key);
}

/** 5 minute signed URL. In local mode this points to the private route in the app. */
export async function signedDownloadUrl(key: string, expiresSeconds = 300): Promise<string> {
  if (storageLocal) {
    const expires = Date.now() + expiresSeconds * 1000;
    const signature = localSignature(key, expires);
    return `${env.APP_BASE_URL}/api/storage/local?key=${encodeURIComponent(key)}&expires=${expires}&signature=${encodeURIComponent(signature)}`;
  }
  try {
    const client = r2Client();
    return await getSignedUrl(
      client,
      new GetObjectCommand({ Bucket: env.R2_BUCKET, Key: key }),
      { expiresIn: expiresSeconds },
    );
  } catch {
    throw new AppError("STORAGE_UNAVAILABLE");
  }
}

export function storageMode(): "local" | "r2" {
  return storageLocal ? "local" : "r2";
}
