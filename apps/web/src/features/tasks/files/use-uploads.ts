import type { AttachmentPlace } from "@devidian/shared";
import { useRef, useState } from "react";
import { getServerConfig } from "../../../lib/server-config.api.js";
import { uploadFile } from "../../../lib/upload-file.js";
import { uploadUrl } from "./files.api.js";

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
}

export interface Upload {
  key: string;
  taskId: string;
  name: string;
  progress: number;
  error?: string;
  cancel: () => void;
  // Left out when trying again won't help.
  retry?: () => void;
}

type OnDone = (file: UploadedFile) => unknown;

function messageOf(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Upload failed";
}

// Sends files one after the other, so they stay in the order they were picked in.
export function useUploads(taskId: string, place: AttachmentPlace) {
  const [all, setAll] = useState<Upload[]>([]);
  const queue = useRef(Promise.resolve());

  function change(key: string, changes: Partial<Upload>) {
    setAll((current) =>
      current.map((upload) => {
        if (upload.key !== key) {
          return upload;
        }
        return { ...upload, ...changes };
      }),
    );
  }

  function drop(key: string) {
    setAll((current) => current.filter((upload) => upload.key !== key));
  }

  async function send(key: string, file: File, onDone: OnDone, signal: AbortSignal) {
    if (signal.aborted) {
      return;
    }
    const { maxUploadMb } = await getServerConfig();
    if (file.size > maxUploadMb * 1024 * 1024) {
      change(key, { error: `Larger than ${String(maxUploadMb)} MB` });
      return;
    }
    const onProgress = (progress: number) => {
      change(key, { progress });
    };
    const url = uploadUrl(taskId, file.name, place);
    const id = await uploadFile(url, file, { onProgress, signal });
    await onDone({ id, name: file.name, size: file.size });
    drop(key);
  }

  function start(key: string, file: File, onDone: OnDone) {
    const controller = new AbortController();
    change(key, {
      progress: 0,
      error: undefined,
      retry: undefined,
      cancel: () => {
        controller.abort();
        drop(key);
      },
    });
    queue.current = queue.current.then(() =>
      send(key, file, onDone, controller.signal).catch((error: unknown) => {
        const retry = () => {
          start(key, file, onDone);
        };
        change(key, { error: messageOf(error), retry });
      }),
    );
  }

  return {
    // The panel can show another task before these are done.
    uploads: all.filter((upload) => upload.taskId === taskId),
    add: (files: File[], onDone: OnDone) => {
      const added = files.map((file) => ({ key: crypto.randomUUID(), file }));
      setAll((current) => [
        ...current,
        ...added.map(({ key, file }) => ({
          key,
          taskId,
          name: file.name,
          progress: 0,
          cancel: () => undefined,
        })),
      ]);
      for (const { key, file } of added) {
        start(key, file, onDone);
      }
    },
  };
}

export type Uploads = ReturnType<typeof useUploads>;
