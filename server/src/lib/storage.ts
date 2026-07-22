import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? "documents";

// Lazily created so the rest of the app (auth, universities, etc.) still
// runs locally before Supabase credentials are configured — only the
// document/import upload routes actually need this.
let client: SupabaseClient | null = null;
function getClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to upload or read documents");
  }
  // Service-role client: bypasses row-level security, used only server-side
  // to manage uploads on behalf of authenticated users. Never expose this
  // key to the client.
  client = createClient(url, key);
  return client;
}

export async function uploadToStorage(params: {
  buffer: Buffer;
  originalName: string;
  contentType: string;
  folder: string;
}): Promise<string> {
  const ext = params.originalName.includes(".") ? params.originalName.split(".").pop() : undefined;
  const key = `${params.folder}/${randomUUID()}${ext ? `.${ext}` : ""}`;

  const { error } = await getClient()
    .storage.from(BUCKET)
    .upload(key, params.buffer, { contentType: params.contentType, upsert: false });
  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  return key;
}

export async function deleteFromStorage(key: string): Promise<void> {
  await getClient().storage.from(BUCKET).remove([key]);
}

/** Short-lived signed URL so the browser can download directly from storage. */
export async function getSignedDownloadUrl(key: string, filename: string): Promise<string> {
  const { data, error } = await getClient()
    .storage.from(BUCKET)
    .createSignedUrl(key, 60, { download: filename });
  if (error) throw new Error(`Couldn't create download link: ${error.message}`);
  return data.signedUrl;
}
