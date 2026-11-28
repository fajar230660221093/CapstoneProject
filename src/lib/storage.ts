import { createClient } from "@/lib/supabase/server";
import type { StorageBucket } from "@/lib/storage-shared";

export type {
  AttachmentMeta,
  StorageBucket,
} from "@/lib/storage-shared";
export { buildStoragePath, sanitizeFileName } from "@/lib/storage-shared";

export interface SignedUrlOptions {
  /** Paksa unduh dengan nama berkas tertentu, atau true untuk unduh. */
  download?: string | boolean;
}

/** Buat tautan sementara (berkas privat). Default 1 jam agar preview tidak cepat kedaluwarsa. */
export async function createSignedUrl(
  bucket: StorageBucket,
  path: string,
  expiresInSeconds = 3600,
  options?: SignedUrlOptions,
): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds, options);

  if (error) {
    console.error("Gagal membuat tautan berkas:", error.message);
    return null;
  }
  return data.signedUrl;
}
