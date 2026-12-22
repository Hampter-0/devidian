import type { Story, Task } from "@devidian/shared";
import { useEffect, useState } from "react";
import { parseMarkdown, plainText } from "../../components/ui/rich-text/markdown.js";
import { mentionedIds } from "../../components/ui/rich-text/mentions.js";
import {
  addComment,
  deleteComment,
  editComment,
  listStories,
  pinComment,
  reactToComment,
} from "./task-extras.api.js";
import { usePeople } from "./use-people.js";

// The task's comments and what happened to it, read again whenever the task changes. The view
// hears about new and deleted comments, as it shows how many there are.
export function useStories(task: Task, onCountChange: () => Promise<void>) {
  const people = usePeople();
  const [stories, setStories] = useState<Story[]>([]);
  const [failed, setFailed] = useState(false);
  const taskId = task.id;

  // Goes up after every comment, to read the list again.
  const [version, setVersion] = useState(0);

  // The places a task has don't show in the time it was last changed.
  const places = task.projects.map((project) => project.key).join();
  useEffect(() => {
    let active = true;
    listStories(taskId)
      .then((list) => {
        if (active) {
          setStories(list);
          setFailed(false);
        }
      })
      .catch(() => {
        setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [taskId, task.updatedAt, places, version]);

  // Resolves with whether it was saved.
  async function save(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      setFailed(true);
      return false;
    }
    setVersion((current) => current + 1);
    return true;
  }

  function counted(action: () => Promise<void>) {
    return save(async () => {
      await action();
      await onCountChange();
    });
  }

  return {
    stories,
    failed,
    // Everyone a comment can name.
    people,
    add: (text: string, parentId?: string) =>
      counted(() =>
        addComment(taskId, {
          text,
          parentId,
          mentionIds: mentionedIds(plainText(parseMarkdown(text)), people),
        }),
      ),
    edit: (story: Story, text: string) => save(() => editComment(story.id, text)),
    remove: (story: Story) => counted(() => deleteComment(story.id)),
    pin: (story: Story, pinned: boolean) => save(() => pinComment(story.id, pinned)),
    react: (story: Story, emoji: string, on: boolean) =>
      save(() => reactToComment(story.id, emoji, on)),
  };
}

export type Stories = ReturnType<typeof useStories>;
