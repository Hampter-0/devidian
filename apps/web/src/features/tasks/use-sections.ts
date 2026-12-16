import type { Section, UpdateSectionInput } from "@devidian/shared";
import { useState } from "react";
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
  const [list, setList] = useState(initialSections);
  // The section just added, so its name field can take the focus.
  const [fresh, setFresh] = useState<string | null>(null);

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
    add: () =>
      attempt(async () => {
        const created = await createSection(projectKey, NEW_SECTION_NAME);
        setList((current) => [...current, created]);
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
