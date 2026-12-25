export const SPRINT_VIEWS = ["board", "planning", "poker", "report"] as const;
export type SprintView = (typeof SPRINT_VIEWS)[number];
