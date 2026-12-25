import { LIVE_HEADER } from "@devidian/shared";
import { z } from "zod";
import { liveId } from "./live/live-connection.js";

const uploadedSchema = z.object({ id: z.string() });
const errorSchema = z.object({ message: z.string() });

interface UploadOptions {
  // From 0 to 1.
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// fetch can't tell how far an upload is, so this takes the older way.
export function uploadFile(url: string, file: File, { onProgress, signal }: UploadOptions = {}) {
  return new Promise<string>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.setRequestHeader("content-type", "application/octet-stream");
    const live = liveId();
    if (live) {
      request.setRequestHeader(LIVE_HEADER, live);
    }
    request.upload.onprogress = ({ loaded, total }) => {
      onProgress?.(loaded / Math.max(total, 1));
    };
    request.onload = () => {
      const body = parsed(request.responseText);
      const uploaded = uploadedSchema.safeParse(body);
      if (request.status === 201 && uploaded.success) {
        resolve(uploaded.data.id);
        return;
      }
      reject(new Error(errorSchema.safeParse(body).data?.message ?? "Upload failed"));
    };
    request.onerror = () => {
      reject(new Error("Upload failed"));
    };
    request.onabort = () => {
      reject(new Error("Upload stopped"));
    };
    signal?.addEventListener("abort", () => {
      request.abort();
    });
    request.send(file);
  });
}
