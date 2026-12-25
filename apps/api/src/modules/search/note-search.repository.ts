import {
  and,
  desc,
  eq,
  inArray,
  note,
  or,
  projectMember,
  projectTeam,
  sql,
  storedFile,
  teamMember,
  vault,
  vaultFile,
  type Database,
} from "@devidian/db";
import { canvasText } from "../vault/canvas-text.js";
import { hasAll, type Page } from "./matching.js";
import type { FileMatch } from "./task-search.repository.js";

export interface NoteMatch {
  id: string;
  vaultId: string;
  folderId: string | null;
  title: string;
  content: string;
}

export interface NoteSearchRepository {
  // The vaults someone belongs to, not the ones that are only shared with them.
  vaultsOf: (userId: string) => Promise<string[]>;
  notes: (vaultIds: string[], words: string[], page: Page) => Promise<NoteMatch[]>;
  // Once for each note that shows it.
  files: (
    vaultIds: string[],
    words: string[],
    page: Page,
  ) => Promise<(FileMatch & { note: Omit<NoteMatch, "content"> })[]>;
}

const place = {
  id: note.id,
  vaultId: note.vaultId,
  folderId: note.folderId,
  title: note.title,
};

export function createNoteSearchRepository(db: Database): NoteSearchRepository {
  return {
    vaultsOf: async (userId) => {
      const teams = db
        .select({ id: teamMember.teamId })
        .from(teamMember)
        .where(eq(teamMember.userId, userId));
      const direct = db
        .select({ id: projectMember.projectId })
        .from(projectMember)
        .where(eq(projectMember.userId, userId));
      const throughTeam = db
        .select({ id: projectTeam.projectId })
        .from(projectTeam)
        .where(inArray(projectTeam.teamId, teams));
      const rows = await db
        .select({ id: vault.id })
        .from(vault)
        .where(
          or(
            eq(vault.ownerId, userId),
            vault.isCompany,
            inArray(vault.teamId, teams),
            inArray(vault.projectId, direct),
            inArray(vault.projectId, throughTeam),
          ),
        );
      return rows.map(({ id }) => id);
    },
    notes: (vaultIds, words, { limit, offset }) => {
      const properties = sql`jsonb_path_query_array(${note.properties}, '$[*].value')::text`;
      return db
        .select({ ...place, content: note.content })
        .from(note)
        .where(
          and(
            inArray(note.vaultId, vaultIds),
            hasAll(words, [note.title, note.content, properties, canvasText]),
          ),
        )
        .orderBy(sql`${hasAll(words, [note.title])} desc`, desc(note.updatedAt), note.id)
        .limit(limit)
        .offset(offset);
    },
    files: (vaultIds, words, { limit, offset }) =>
      db
        .select({
          id: vaultFile.id,
          name: vaultFile.name,
          size: storedFile.size,
          createdAt: vaultFile.createdAt,
          note: place,
        })
        .from(vaultFile)
        .innerJoin(storedFile, eq(storedFile.id, vaultFile.fileId))
        .innerJoin(
          note,
          and(
            eq(note.vaultId, vaultFile.vaultId),
            sql`position(${vaultFile.id}::text in ${note.content}) > 0`,
          ),
        )
        .where(and(inArray(vaultFile.vaultId, vaultIds), hasAll(words, [vaultFile.name])))
        .orderBy(desc(vaultFile.createdAt), vaultFile.id, desc(note.updatedAt), note.id)
        .limit(limit)
        .offset(offset),
  };
}
