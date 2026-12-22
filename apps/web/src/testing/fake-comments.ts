import type { NewCommentInput, Person, Story, Task } from "@devidian/shared";

export interface FakeStoriesState {
  stories: Record<string, Story[]>;
}

interface CommentRequest {
  id: string;
  part: string | undefined;
  method: string;
  body: unknown;
}

const done = () => new Response(null, { status: 204 });

export function addComment(
  state: FakeStoriesState,
  task: Task,
  author: Person,
  input: NewCommentInput,
) {
  const { text, parentId = null } = input;
  task.commentCount += 1;
  const story: Story = {
    id: crypto.randomUUID(),
    kind: "comment",
    text,
    author,
    createdAt: new Date().toISOString(),
    editedAt: null,
    parentId,
    pinned: false,
    reactions: [],
  };
  state.stories[task.id] = [...(state.stories[task.id] ?? []), story];
  return done();
}

function react(story: Story, me: Person, { emoji, on }: { emoji: string; on: boolean }) {
  const rest = story.reactions.filter((reaction) => reaction.emoji !== emoji);
  story.reactions = rest;
  if (on) {
    story.reactions = [...rest, { emoji, userIds: [me.id] }];
  }
}

function changeComment(state: FakeStoriesState, storyId: string, method: string, body: unknown) {
  for (const [taskId, stories] of Object.entries(state.stories)) {
    if (method === "DELETE") {
      state.stories[taskId] = stories.filter((story) => story.id !== storyId);
    }
    const story = stories.find((item) => item.id === storyId);
    if (story && method === "PATCH") {
      Object.assign(story, body, { editedAt: new Date().toISOString() });
    }
  }
  return done();
}

// Handles /api/comments/:id, with /pin and /reactions under it.
export function commentResponse(state: FakeStoriesState, me: Person, request: CommentRequest) {
  const { id, part, method, body } = request;
  const story = Object.values(state.stories)
    .flat()
    .find((item) => item.id === id);
  if (story && part === "reactions") {
    react(story, me, body as { emoji: string; on: boolean });
    return done();
  }
  if (story && part === "pin") {
    Object.assign(story, body);
    return done();
  }
  return changeComment(state, id, method, body);
}
