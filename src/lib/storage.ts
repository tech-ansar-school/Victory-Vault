import { supabase } from "./supabase";

export const MEDIA_BUCKET = "media";

export type MediaFolder = "images" | "papers" | "submissions";

function safeName(name: string) {
  const cleaned = name.replace(/[^a-zA-Z0-9.-]/g, "_").replace(/_+/g, "_");
  return cleaned.slice(-80) || "file";
}

/**
 * Uploads a file to Supabase Storage and returns its public URL.
 * Staff can write to any folder; the public research form may only use "submissions".
 */
export async function uploadMedia(
  file: Blob,
  folder: MediaFolder,
  originalName: string,
  contentType?: string,
): Promise<string> {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const path = `${folder}/${id}_${safeName(originalName)}`;

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: contentType || file.type || "application/octet-stream",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(error.message);

  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}
