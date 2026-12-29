import type { Repository, Section } from "@devidian/shared";

export const PROVIDER_LABELS: Record<Repository["provider"], string> = {
  github: "GitHub",
  gitlab: "GitLab",
};

export function sectionChoices(sections: Section[]) {
  return [
    { value: "", label: "Leave it where it is" },
    ...sections.map(({ id, name }) => ({ value: id, label: `Move it to ${name}` })),
  ];
}

export function chosenSection(value: unknown) {
  if (typeof value !== "string" || value === "") {
    return null;
  }
  return value;
}
