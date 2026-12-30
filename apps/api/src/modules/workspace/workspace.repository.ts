import { eq, workspace, type Database } from "@devidian/db";

export interface WorkspaceRow {
  id: string;
  name: string;
  logo: string | null;
  icon: string | null;
  accent: string | null;
}

export interface WorkspaceRepository {
  find: () => Promise<WorkspaceRow | undefined>;
  update: (id: string, changes: Partial<Omit<WorkspaceRow, "id">>) => Promise<void>;
}

export function createWorkspaceRepository(db: Database): WorkspaceRepository {
  return {
    find: async () => {
      const [row] = await db
        .select({
          id: workspace.id,
          name: workspace.name,
          logo: workspace.logo,
          icon: workspace.icon,
          accent: workspace.accent,
        })
        .from(workspace)
        .limit(1);
      return row;
    },
    update: async (id, changes) => {
      await db.update(workspace).set(changes).where(eq(workspace.id, id));
    },
  };
}
