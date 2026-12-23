import { fileType, type Attachment, type Person, type Story } from "@devidian/shared";
import { vi } from "vitest";
import type { FakeTask } from "./fake-tasks.js";

export interface FakeFilesState {
  attachments: Attachment[];
  stories: Record<string, Story[]>;
  tasks: FakeTask[];
}

// Which task a file is on; the API doesn't say it in its answers.
const taskOf = new WeakMap<Attachment, string>();

export function fakeStory(kind: Story["kind"], text: string, author: Person): Story {
  return {
    id: crypto.randomUUID(),
    kind,
    text,
    author,
    createdAt: new Date().toISOString(),
    editedAt: null,
    parentId: null,
    pinned: false,
    reactions: [],
    attachments: [],
  };
}

export function fakeFile(state: FakeFilesState, task: FakeTask, author: Person, url: string) {
  const query = new URLSearchParams(url.split("?")[1]);
  const file: Attachment = {
    id: crypto.randomUUID(),
    name: query.get("name") ?? "",
    size: 2048,
    place: query.get("place") as Attachment["place"],
    storyId: null,
    author,
    createdAt: new Date().toISOString(),
  };
  taskOf.set(file, task.id);
  state.attachments.push(file);
  if (file.place === "task") {
    const story = fakeStory("attached", file.name, author);
    file.storyId = story.id;
    state.stories[task.id] = [...(state.stories[task.id] ?? []), story];
    task.attachmentCount += 1;
  }
  if (fileType(file.name).kind === "image") {
    task.images.push({ id: file.id, name: file.name });
  }
  return file;
}

export function claimFiles(state: FakeFilesState, storyId: string, ids: string[] = []) {
  for (const file of state.attachments.filter(({ id }) => ids.includes(id))) {
    file.place = "task";
    file.storyId = storyId;
  }
}

export function filesOf(state: FakeFilesState, taskId: string) {
  return state.attachments.filter((file) => taskOf.get(file) === taskId && file.place !== "draft");
}

// Handles DELETE /api/attachments/:id.
export function removeFile(state: FakeFilesState, id: string) {
  const file = state.attachments.find((item) => item.id === id);
  state.attachments = state.attachments.filter((item) => item !== file);
  for (const [taskId, stories] of Object.entries(state.stories)) {
    state.stories[taskId] = stories.filter(
      (story) => story.kind !== "attached" || story.id !== file?.storyId,
    );
  }
  return new Response(null, { status: 204 });
}

type Upload = (url: string) => { status: number; body: unknown } | undefined;

// Stands in for the browser's uploads. An upload that gets no answer stays on its way.
export function installFakeUploads(upload: Upload) {
  class FakeRequest {
    upload: { onprogress?: (event: { loaded: number; total: number }) => void } = {};
    status = 0;
    responseText = "";
    onload?: () => void;
    onabort?: () => void;
    private url = "";
    open(_method: string, url: string) {
      this.url = url;
    }
    setRequestHeader() {
      return undefined;
    }
    abort() {
      this.onabort?.();
    }
    send() {
      this.upload.onprogress?.({ loaded: 1, total: 2 });
      queueMicrotask(() => {
        const answer = upload(this.url);
        if (!answer) {
          return;
        }
        this.status = answer.status;
        this.responseText = JSON.stringify(answer.body);
        this.onload?.();
      });
    }
  }
  vi.stubGlobal("XMLHttpRequest", FakeRequest);
}
