import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "node:crypto";

export const ALLOWED_PUBLIC_CONTENT_TYPES = new Set([
  "image/webp",
  "image/avif",
  "image/jpeg",
  "image/png",
  "audio/mpeg",
  "application/pdf",
]);

function getS3Client(): S3Client | null {
  const endpoint = process.env.STORAGE_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.STORAGE_SECRET_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  if (!endpoint || !accessKeyId || !secretAccessKey) return null;

  return new S3Client({
    region: process.env.AWS_REGION || "auto",
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export function validateResumeMagicBytes(buffer: Buffer): { valid: boolean; ext: "pdf" | "docx" | "doc" | null } {
  if (buffer.length < 4) return { valid: false, ext: null };

  // %PDF
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return { valid: true, ext: "pdf" };
  }
  // PK\x03\x04 (DOCX / ZIP)
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    return { valid: true, ext: "docx" };
  }
  // \xD0\xCF\x11\xE0 (Legacy DOC)
  if (buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) {
    return { valid: true, ext: "doc" };
  }

  return { valid: false, ext: null };
}

export async function createPublicMediaPresignedPut(params: {
  folder: "artifacts" | "audio" | "gallery" | "events" | "downloads";
  contentType: string;
  extension: string;
}): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
  if (!ALLOWED_PUBLIC_CONTENT_TYPES.has(params.contentType)) {
    throw new Error("Unsupported content type.");
  }

  const key = `${params.folder}/${crypto.randomUUID()}.${params.extension.replace(/[^a-z0-9]/gi, "")}`;
  const client = getS3Client();
  const bucket = process.env.STORAGE_PUBLIC_BUCKET || "inmm-public-media";
  const cdnUrl = process.env.STORAGE_PUBLIC_CDN_URL || "https://cdn.indiannavalmaritimemuseum.com";

  if (!client) {
    return {
      uploadUrl: `http://localhost:3000/api/admin/uploads/mock-put?key=${encodeURIComponent(key)}`,
      publicUrl: `${cdnUrl}/${key}`,
      key,
    };
  }

  const cmd = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(client, cmd, { expiresIn: 300 });
  return {
    uploadUrl,
    publicUrl: `${cdnUrl.replace(/\/$/, "")}/${key}`,
    key,
  };
}

export async function uploadPrivateResume(buffer: Buffer, ext: "pdf" | "docx" | "doc"): Promise<string> {
  const key = `resumes/${crypto.randomUUID()}.${ext}`;
  const client = getS3Client();
  const bucket = process.env.STORAGE_PRIVATE_BUCKET || "inmm-private-resumes";

  if (!client) {
    return key;
  }

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType:
        ext === "pdf"
          ? "application/pdf"
          : ext === "docx"
            ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            : "application/msword",
    })
  );

  return key;
}

export async function deletePrivateResume(key: string): Promise<void> {
  const client = getS3Client();
  const bucket = process.env.STORAGE_PRIVATE_BUCKET || "inmm-private-resumes";
  if (!client) return;
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function getPrivateResumePresignedGet(key: string): Promise<string> {
  const client = getS3Client();
  const bucket = process.env.STORAGE_PRIVATE_BUCKET || "inmm-private-resumes";
  if (!client) {
    return `http://localhost:3000/api/admin/uploads/mock-resume?key=${encodeURIComponent(key)}`;
  }

  const cmd = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(client, cmd, { expiresIn: 60 });
}
