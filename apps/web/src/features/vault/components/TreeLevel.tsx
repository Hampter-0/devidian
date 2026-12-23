import { useVaultContext } from "../vault-context.js";
import { foldersIn, notesIn } from "../vault-tree.js";
import { FolderRow } from "./FolderRow.js";
import { NoteRow } from "./NoteRow.js";

interface TreeLevelProps {
  // Null for the top of the vault.
  folderId: string | null;
  depth: number;
}

export function TreeLevel({ folderId, depth }: TreeLevelProps) {
  const { vault } = useVaultContext();
  return (
    <ul>
      {foldersIn(vault, folderId).map((folder) => (
        <FolderRow key={folder.id} folder={folder} depth={depth} />
      ))}
      {notesIn(vault, folderId).map((note) => (
        <NoteRow key={note.id} note={note} depth={depth} />
      ))}
    </ul>
  );
}
