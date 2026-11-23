import { useQuery } from "@tanstack/react-query";
import { blocksClient } from "./client";

// Pictures (member photos, studio logos) in Blocks Data Storage, "Default" configuration.
// Upload: ask for a pre-signed URL, then PUT the bytes there. Read: files.get returns a short-lived
// download URL, so it is fetched again when it gets old.

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

/** The reason a picture can't be used, as a translation key, or undefined when it can. */
export function imageProblem(file: { type: string; size: number }): "files.error.type" | "files.error.size" | undefined {
  if (!IMAGE_TYPES.includes(file.type)) return "files.error.type";
  if (file.size > MAX_IMAGE_BYTES) return "files.error.size";
  return undefined;
}

type Presign = { uploadUrl?: string; fileId?: string; requiredHeaders?: Record<string, string>; isSuccess?: boolean; errors?: unknown };

/** Uploads a picture and returns its file id. `tags` help find it later (e.g. "member-photo,flow-fitness"). */
export async function uploadImage(file: File, tags: string): Promise<string> {
  const presign = (await blocksClient.data.files.presignedUploadUrl({
    name: file.name || "picture", configurationName: "Default", accessModifier: "Private", tags
  })) as Presign;
  if (!presign?.isSuccess || !presign.uploadUrl || !presign.fileId) throw new Error(`Upload refused: ${JSON.stringify(presign?.errors ?? {})}`);
  await blocksClient.data.files.uploadToUrl({ url: presign.uploadUrl, body: file, contentType: file.type, headers: presign.requiredHeaders });
  return presign.fileId;
}

/** A viewable URL for a stored picture, or undefined while loading or when there is none. */
export function useImageUrl(fileId: string | null | undefined): string | undefined {
  const query = useQuery({
    queryKey: ["file", fileId],
    queryFn: async () => ((await blocksClient.data.files.get(fileId as string, { configurationName: "Default" })) as { url?: string }).url ?? "",
    enabled: Boolean(fileId),
    staleTime: 10 * 60_000
  });
  return query.data || undefined;
}
