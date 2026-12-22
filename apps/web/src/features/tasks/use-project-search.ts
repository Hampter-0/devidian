import type { Task } from "@devidian/shared";
import { useState, type KeyboardEvent } from "react";
import { useTaskListContext } from "./task-list-context.js";

// Typing a project's name to add the task to it, or to make a new project with that name.
export function useProjectSearch(task: Task, onDone: () => void) {
  const { projects, actions } = useTaskListContext();
  const [query, setQuery] = useState("");
  const name = query.trim();
  const needle = name.toLowerCase();
  const taken = new Set(task.projects.map((project) => project.key));
  const matches = projects.filter(
    (project) => !taken.has(project.key) && project.name.toLowerCase().includes(needle),
  );
  const exists = projects.some((project) => project.name.toLowerCase() === needle);
  const canCreate = name !== "" && !exists;

  function pick(projectKey: string) {
    setQuery("");
    void actions.addToProject(task, projectKey);
  }

  function create() {
    setQuery("");
    void actions.addToNewProject(task, name);
  }

  function removeLast() {
    const last = task.projects.at(-1);
    if (last) {
      void actions.removeFromProject(task, last.key);
    }
  }

  function pickFirst() {
    const [first] = matches;
    if (first && name !== "") {
      pick(first.key);
      return;
    }
    if (canCreate) {
      create();
    }
  }

  return {
    query,
    name,
    setQuery,
    matches,
    canCreate,
    pick,
    create,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        pickFirst();
      }
      if (event.key === "Backspace" && query === "") {
        removeLast();
      }
      if (event.key === "Escape") {
        event.stopPropagation();
        onDone();
      }
    },
  };
}

export type ProjectSearch = ReturnType<typeof useProjectSearch>;
