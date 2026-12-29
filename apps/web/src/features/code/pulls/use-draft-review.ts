import { reviewPullSchema, type ReviewPullInput } from "@devidian/shared";
import { useState } from "react";
import type { PullPlace } from "./pulls.api.js";

export type LineComment = ReviewPullInput["comments"][number];

const commentsSchema = reviewPullSchema.shape.comments;

function savedIn(key: string): LineComment[] {
  try {
    return commentsSchema.parse(JSON.parse(localStorage.getItem(key) ?? "[]"));
  } catch {
    return [];
  }
}

// Comments on lines that aren't sent yet. They stay on this device until they are.
export function useDraftReview({ repositoryId, number }: PullPlace) {
  const key = `review-${repositoryId}-${number.toString()}`;
  const [comments, setComments] = useState(() => savedIn(key));

  function save(next: LineComment[]) {
    setComments(next);
    if (next.length === 0) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(next));
  }

  return {
    comments,
    add: (comment: LineComment) => {
      save([...comments, comment]);
    },
    remove: (comment: LineComment) => {
      save(comments.filter((one) => one !== comment));
    },
    clear: () => {
      save([]);
    },
  };
}

export type DraftReview = ReturnType<typeof useDraftReview>;
