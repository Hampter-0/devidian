import type { CommentSpot, NoteComment } from "@devidian/shared";
import { placeOf, sizeOf, type FlowNode } from "../canvas-model.js";
import type { Place } from "../sketch-path.js";

export interface CommentThread {
  first: NoteComment;
  spot: CommentSpot;
  replies: NoteComment[];
}

export function threadsOf(comments: NoteComment[]): CommentThread[] {
  return comments.flatMap((first) => {
    if (!first.spot) {
      return [];
    }
    const replies = comments.filter(({ replyToId }) => replyToId === first.id);
    return [{ first, spot: first.spot, replies }];
  });
}

export const allOf = ({ first, replies }: CommentThread) => [first, ...replies];

// A comment is on whatever lies on top there, or on the canvas itself.
export function spotAt({ x, y }: Place, nodes: FlowNode[]): CommentSpot {
  const under = nodes.findLast((node) => {
    const at = placeOf(node, nodes);
    const { width, height } = sizeOf(node);
    return x >= at.x && x <= at.x + width && y >= at.y && y <= at.y + height;
  });
  if (!under) {
    return { x, y, item: null };
  }
  return { x, y, item: { id: under.id, ...placeOf(under, nodes) } };
}

// Where a comment is now. It stays where it was when the thing it was on is gone.
export function placeOfSpot({ x, y, item }: CommentSpot, nodes: FlowNode[]): Place {
  const node = item && nodes.find(({ id }) => id === item.id);
  if (!node) {
    return { x, y };
  }
  const now = placeOf(node, nodes);
  return { x: x + now.x - item.x, y: y + now.y - item.y };
}
