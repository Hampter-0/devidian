export const SPRINT_VIEWS = ["board", "planning"] as const;
export type SprintView = (typeof SPRINT_VIEWS)[number];
