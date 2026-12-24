import type { NoteTarget } from "@devidian/shared";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { useContext } from "react";
import { EmbedContext, type EmbedProps } from "./embed-context.js";
import { embedText } from "./note-embed.js";

export function EmbedView({ node, editor, updateAttributes, deleteNode }: NodeViewProps) {
  const renderEmbed = useContext(EmbedContext);
  const { title, heading } = node.attrs as NoteTarget;
  if (!renderEmbed) {
    return <NodeViewWrapper as="span">{embedText(node.attrs)}</NodeViewWrapper>;
  }
  let changes: Pick<EmbedProps, "onHeading" | "onRemove"> = {};
  if (editor.isEditable) {
    changes = {
      onHeading: (next) => {
        updateAttributes({ heading: next });
      },
      onRemove: deleteNode,
    };
  }
  return (
    <NodeViewWrapper as="div" data-embed contentEditable={false}>
      {renderEmbed({ title, heading, ...changes })}
    </NodeViewWrapper>
  );
}
