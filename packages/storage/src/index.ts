import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const globalForStorage = globalThis as unknown as {
  s3Client?: S3Client;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} environment variable is not set`);
  }
  return value;
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.S3_BUCKET_NAME
  );
}

export function getS3Client(): S3Client {
  if (!globalForStorage.s3Client) {
    globalForStorage.s3Client = new S3Client({
      region: process.env.AWS_REGION || "auto",
      endpoint: requireEnv("AWS_ENDPOINT_URL_S3"),
      credentials: {
        accessKeyId: requireEnv("AWS_ACCESS_KEY_ID"),
        secretAccessKey: requireEnv("AWS_SECRET_ACCESS_KEY"),
      },
      forcePathStyle: true,
    });
  }

  return globalForStorage.s3Client;
}

export function getBucketName(): string {
  return requireEnv("S3_BUCKET_NAME");
}

export async function createPresignedUploadUrl(options: {
  key: string;
  contentType: string;
  expiresIn?: number;
}): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: getBucketName(),
    Key: options.key,
    ContentType: options.contentType,
  });

  return getSignedUrl(getS3Client(), command, {
    expiresIn: options.expiresIn ?? 300,
  });
}

export async function createPresignedDownloadUrl(options: {
  key: string;
  expiresIn?: number;
}): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: getBucketName(),
    Key: options.key,
  });

  return getSignedUrl(getS3Client(), command, {
    expiresIn: options.expiresIn ?? 300,
  });
}

export async function uploadObject(options: {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType?: string;
}): Promise<void> {
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: getBucketName(),
      Key: options.key,
      Body: options.body,
      ContentType: options.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );
}

export async function getObjectBuffer(key: string): Promise<{
  body: Uint8Array;
  contentType: string;
}> {
  const response = await getS3Client().send(
    new GetObjectCommand({
      Bucket: getBucketName(),
      Key: key,
    })
  );

  if (!response.Body) {
    throw new Error(`Object not found in R2: ${key}`);
  }

  const bytes = await response.Body.transformToByteArray();
  return {
    body: bytes,
    contentType: response.ContentType || "application/octet-stream",
  };
}

export async function deleteObject(key: string): Promise<void> {
  await getS3Client().send(
    new DeleteObjectCommand({
      Bucket: getBucketName(),
      Key: key,
    })
  );
}

export function getPublicObjectUrl(key: string): string {
  const normalizedKey = key.replace(/^\/+/, "");
  const publicBase = process.env.S3_PUBLIC_URL?.trim();
  if (publicBase) {
    return `${publicBase.replace(/\/+$/, "")}/${normalizedKey}`;
  }
  return `/api/media/${normalizedKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;
}

export function buildStorageKey(folder: string, filename: string): string {
  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, "").replace(/^\/+|\/+$/g, "");
  const cleanName = filename
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "-")
    .replace(/-+/g, "-");
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${safeFolder}/${stamp}-${cleanName}`;
}
