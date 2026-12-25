import type { Section, UpdateSectionInput } from "@devidian/shared";
import { useState } from "react";
import { useServerCopy } from "../../lib/live/use-server-copy.js";
import { byPosition, positionsBetween } from "./task-order.js";
import { createSection, deleteSection, updateSection } from "./sections.api.js";

type Attempt = (action: () => Promise<void>) => Promise<void>;

export const NEW_SECTION_NAME = "Untitled section";

function withReplaced(sections: Section[], updated: Section) {
  return sections.map((section) => {
    if (section.id === updated.id) {
      return updated;
    }
    return section;
  });
}

export function useSections(
  projectKey: string,
  initialSections: Section[],
  attempt: Attempt,
  onRemoved: (sectionId: string) => void,
) {
  const [list, setList] = useServerCopy(initialSections);
  // The section just added, so its name field can take the focus.
  const [fresh, setFresh] = useState<string | null>(null);

  // Where a section goes to end up before the one at `index`.
  function positionAt(index: number) {
    const sorted = [...list].sort(byPosition);
    const [position = 1] = positionsBetween(sorted[index - 1], sorted[index], 1);
    return position;
  }

  function insert(section: Section) {
    setList((current) => [...current, section]);
  }

  function replace(updated: Section) {
    setList((current) => withReplaced(current, updated));
  }

  async function save(section: Section, changes: UpdateSectionInput) {
    replace({ ...section, ...changes });
    try {
      replace(await updateSection(projectKey, section.id, changes));
    } catch (error) {
      replace(section);
      throw error;
    }
  }

  return {
    list,
    fresh,
    positionAt,
    insert,
    startRename: (section: Section) => {
      setFresh(null);
      // The menu this comes from first gives the focus back to its button.
      setTimeout(() => {
        setFresh(section.id);
      }, 20);
    },
    add: (index = list.length) =>
      attempt(async () => {
        const created = await createSection(projectKey, NEW_SECTION_NAME, positionAt(index));
        insert(created);
        setFresh(created.id);
      }),
    rename: (section: Section, name: string) => attempt(() => save(section, { name })),
    move: (section: Section, position: number) => attempt(() => save(section, { position })),
    remove: (section: Section) =>
      attempt(async () => {
        await deleteSection(projectKey, section.id);
        setList((current) => current.filter((item) => item.id !== section.id));
        onRemoved(section.id);
      }),
  };
}

export type SectionActions = ReturnType<typeof useSections>;
