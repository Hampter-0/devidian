import { ChevronRight, Pencil } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { cn } from "../../../lib/cn.js";
import { tagNodes, type TagNode } from "../tag-tree.js";
import { useVaultContext } from "../vault-context.js";

function TagRow({ node }: { node: TagNode }) {
  const { vault, filter, setRenamingTag } = useVaultContext();
  const indent = { "--indent": `${String(node.depth * 0.875 + 0.5)}rem` } as CSSProperties;
  const row = (
    <button
      type="button"
      aria-label={`Notes with #${node.tag}, ${String(node.count)}`}
      style={indent}
      className="flex h-8 w-full cursor-pointer items-center gap-1 rounded-md pr-2 pl-(--indent) text-left text-sm text-text-muted hover:bg-panel-raised hover:text-text"
      onClick={() => {
        filter.showTag(node.tag);
      }}
    >
      <span className="text-obsidian-300">#</span>
      <span className="min-w-0 flex-1 truncate">{node.name}</span>
      <span className="text-xs tabular-nums">{node.count}</span>
    </button>
  );
  if (!vault.full) {
    return <li>{row}</li>;
  }
  const rename = {
    label: "Rename tag",
    icon: <Pencil />,
    onSelect: () => {
      setRenamingTag(node.tag);
    },
  };
  return (
    <li>
      <ContextMenu groups={[[rename]]}>
        <div>{row}</div>
      </ContextMenu>
    </li>
  );
}

// Every tag in the vault, under its notes.
export function TagSection() {
  const { vault } = useVaultContext();
  const [open, setOpen] = useState(true);
  const nodes = tagNodes(vault.notes);
  if (nodes.length === 0) {
    return null;
  }
  return (
    <section aria-label="Tags" className="mt-4 border-t border-border pt-2">
      <button
        type="button"
        aria-expanded={open}
        className="flex h-8 w-full cursor-pointer items-center gap-1 rounded-md px-1 text-xs font-medium text-text-muted hover:text-text"
        onClick={() => {
          setOpen(!open);
        }}
      >
        <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        Tags
      </button>
      {open && (
        <ul>
          {nodes.map((node) => (
            <TagRow key={node.tag} node={node} />
          ))}
        </ul>
      )}
    </section>
  );
}
