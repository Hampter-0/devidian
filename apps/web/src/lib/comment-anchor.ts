export const commentAnchor = (commentId: string) => `comment-${commentId}`;

// Whether the address points at this comment.
export const isLinkedComment = (commentId: string) =>
  window.location.hash === `#${commentAnchor(commentId)}`;
