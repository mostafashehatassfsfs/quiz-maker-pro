import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";

let client: S3Client | null = null;
let bucket = "";
let publicUrl = "";

function getClient(): S3Client {
  if (client) return client;

  const region = process.env.S3_REGION || "auto";
  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY;
  const secretAccessKey = process.env.S3_SECRET_KEY;
  bucket = process.env.S3_BUCKET || "quiz-maker";
  publicUrl = (process.env.S3_PUBLIC_URL || endpoint || "").replace(/\/$/, "");

  if (!accessKeyId || !secretAccessKey) {
    console.warn("S3 not configured — file uploads disabled");
    client = null as any;
    return null as any;
  }

  client = new S3Client({
    region,
    endpoint: endpoint || undefined,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: !endpoint?.includes("amazonaws.com"),
  });

  return client;
}

export function isS3Enabled(): boolean {
  return !!process.env.S3_ACCESS_KEY && !!process.env.S3_SECRET_KEY;
}

export async function uploadFile(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<{ url: string; key: string }> {
  const s3 = getClient();
  if (!s3) throw new Error("S3 not configured");

  const ext = fileName.split(".").pop() || "bin";
  const key = `uploads/${crypto.randomUUID()}.${ext}`;

  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: buffer,
    ContentType: mimeType,
    CacheControl: "public, max-age=31536000, immutable",
  }));

  const url = publicUrl ? `${publicUrl}/${key}` : key;
  return { url, key };
}

export async function deleteFile(key: string): Promise<void> {
  const s3 = getClient();
  if (!s3) return;
  try {
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch (err: any) {
    console.warn("S3 delete error:", err.message);
  }
}

export async function getSignedDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
  const s3 = getClient();
  if (!s3) throw new Error("S3 not configured");
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn });
}
