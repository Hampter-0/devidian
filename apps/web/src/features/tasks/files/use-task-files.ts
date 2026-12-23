import type { Attachment, Story, Task } from "@devidian/shared";
import { createContext, useContext, useEffect, useState } from "react";
import { pickFiles } from "../../../lib/pick-files.js";
import type { ViewerFile } from "../../../components/ui/files/viewer-file.js";
import type { Stories } from "../use-stories.js";
import { deleteAttachment, listAttachments } from "./files.api.js";
import { useTaskUploads } from "./use-task-uploads.js";

interface OpenedFile {
  file: ViewerFile;
  among: Attachment[];
}

function isInComment(file: Attachment, stories: Story[]) {
  return stories.some((story) => story.id === file.storyId && story.kind === "comment");
}

// The files of the open task: on it, in its comments and inside its texts.
export function useOpenTaskFiles(task: Task, stories: Stories, userId: string) {
  const [all, setAll] = useState<Attachment[]>([]);
  const [viewing, setViewing] = useState<ViewerFile>();
  const [deleting, setDeleting] = useState<Attachment>();
  const { uploads, add } = useTaskUploads(task.id, "task");
  const { version } = stories;

  useEffect(() => {
    let active = true;
    listAttachments(task.id)
      .then((list) => {
        if (active) {
          setAll(list);
        }
      })
      // The comments tell when the server can't be reached.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [task.id, task.updatedAt, version]);

  function addFiles(files: File[]) {
    add(files, stories.refresh);
  }

  // Files on the task page through each other, images in the texts too.
  function opened(): OpenedFile | undefined {
    const known = all.find(({ id }) => id === viewing?.id);
    const file = known ?? viewing;
    if (!file) {
      return undefined;
    }
    return { file, among: all.filter(({ place }) => place === known?.place) };
  }

  return {
    taskId: task.id,
    list: all.filter((file) => file.place === "task"),
    uploads,
    add: addFiles,
    pick: () => {
      pickFiles(addFiles);
    },
    opened: opened(),
    open: (file: ViewerFile) => {
      setViewing(file);
    },
    close: () => {
      setViewing(undefined);
    },
    // What someone else put in a comment stays there.
    canDelete: (file: Attachment) =>
      file.place === "task" && (file.author?.id === userId || !isInComment(file, stories.stories)),
    deleting,
    askDelete: setDeleting,
    remove: async ({ id }: Attachment) => {
      setDeleting(undefined);
      setViewing(undefined);
      await stories.save(() => deleteAttachment(id));
      await stories.refresh();
    },
  };
}

export type TaskFiles = ReturnType<typeof useOpenTaskFiles>;

export const TaskFilesContext = createContext<TaskFiles | null>(null);

export function useTaskFiles() {
  const value = useContext(TaskFilesContext);
  if (!value) {
    throw new Error("useTaskFiles needs a TaskFilesContext provider");
  }
  return value;
}
