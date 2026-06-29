import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Storage adapter. Swap drivers via STORAGE_DRIVER env:
 *   - "local": files written under LOCAL_STORAGE_DIR, served by /api/files/[...key]
 *   - "s3":    any S3-compatible bucket (AWS S3, Cloudflare R2, MinIO)
 */
export interface StorageAdapter {
  put(buffer: Buffer, mimeType: string, prefix?: string): Promise<string>; // returns key
  url(key: string): Promise<string>;
  delete(key: string): Promise<void>;
}

function randomKey(prefix: string, mimeType: string): string {
  const ext = mimeType.split("/")[1]?.replace("+xml", "") || "bin";
  const id = crypto.randomBytes(16).toString("hex");
  return `${prefix ? prefix.replace(/\/$/, "") + "/" : ""}${id}.${ext}`;
}

class LocalStorage implements StorageAdapter {
  private dir = process.env.LOCAL_STORAGE_DIR || ".storage";

  private full(key: string) {
    return path.join(process.cwd(), this.dir, key);
  }

  async put(buffer: Buffer, mimeType: string, prefix = "uploads") {
    const key = randomKey(prefix, mimeType);
    const dest = this.full(key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buffer);
    return key;
  }

  async url(key: string) {
    return `/api/files/${key}`;
  }

  async delete(key: string) {
    try {
      await fs.unlink(this.full(key));
    } catch {
      /* ignore missing */
    }
  }

  // used by the file-serving route
  async read(key: string): Promise<Buffer> {
    return fs.readFile(this.full(key));
  }
}

class S3Storage implements StorageAdapter {
  private client: S3Client;
  private bucket = process.env.S3_BUCKET!;
  private publicUrl = process.env.S3_PUBLIC_URL || "";

  constructor() {
    this.client = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: !!process.env.S3_ENDPOINT,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
    });
  }

  async put(buffer: Buffer, mimeType: string, prefix = "uploads") {
    const key = randomKey(prefix, mimeType);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    return key;
  }

  async url(key: string) {
    if (this.publicUrl) return `${this.publicUrl.replace(/\/$/, "")}/${key}`;
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: 3600 }
    );
  }

  async delete(key: string) {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key })
    );
  }
}

class SupabaseStorage implements StorageAdapter {
  private client: SupabaseClient;
  private bucket = process.env.SUPABASE_BUCKET || "buildtrack";

  constructor() {
    this.client = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!,
      { auth: { persistSession: false } }
    );
  }

  async put(buffer: Buffer, mimeType: string, prefix = "uploads") {
    const key = randomKey(prefix, mimeType);
    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(key, buffer, { contentType: mimeType, upsert: false });
    if (error) throw error;
    return key;
  }

  async url(key: string) {
    return this.client.storage.from(this.bucket).getPublicUrl(key).data
      .publicUrl;
  }

  async delete(key: string) {
    await this.client.storage.from(this.bucket).remove([key]);
  }
}

const driver = process.env.STORAGE_DRIVER || "local";
export const storage: StorageAdapter =
  driver === "supabase"
    ? new SupabaseStorage()
    : driver === "s3"
    ? new S3Storage()
    : new LocalStorage();

// Helper for the local file-serving route
export async function readLocal(key: string): Promise<Buffer> {
  return (storage as LocalStorage).read(key);
}
export const isLocalDriver = driver === "local";
