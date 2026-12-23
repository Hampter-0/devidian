import { COMMENT_FILES_MAX } from "@devidian/shared";
import { useState } from "react";
import { deleteAttachment } from "./files.api.js";
import { useTaskUploads } from "./use-task-uploads.js";
import type { UploadedFile } from "../../../components/ui/files/use-uploads.js";

// Files that go along with a comment someone is still writing.
export function useDraftFiles(taskId: string) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const { uploads, add } = useTaskUploads(taskId, "draft");
  const room = COMMENT_FILES_MAX - files.length - uploads.length;
  return {
    files,
    uploads,
    add: (picked: File[]) => {
      add(picked.slice(0, Math.max(room, 0)), (file) => {
        setFiles((current) => [...current, file]);
      });
    },
    remove: (id: string) => {
      setFiles((current) => current.filter((file) => file.id !== id));
      // The server clears drafts nobody sends, so it doesn't matter when this fails.
      void deleteAttachment(id).catch(() => undefined);
    },
    clear: () => {
      setFiles([]);
    },
  };
}

export type DraftFiles = ReturnType<typeof useDraftFiles>;
