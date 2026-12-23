import type { AttachmentPlace } from "@devidian/shared";
import { useUploads } from "../../../components/ui/files/use-uploads.js";
import { uploadUrl } from "./files.api.js";

export function useTaskUploads(taskId: string, place: AttachmentPlace) {
  return useUploads(taskId, (name) => uploadUrl(taskId, name, place));
}
