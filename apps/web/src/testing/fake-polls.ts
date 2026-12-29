import type {
  CreateDecisionInput,
  CreatePollInput,
  Person,
  Poll,
  PollArgumentInput,
  PollOption,
  PollOutcomeInput,
  UpdatePollInput,
} from "@devidian/shared";

export interface FakePollsState {
  polls: Poll[];
}

const jane = { id: "user-1", name: "Jane Doe", image: null };

export function fakeOption(text: string, changes: Partial<PollOption> = {}): PollOption {
  return { id: crypto.randomUUID(), text, votes: 0, voters: [], arguments: [], ...changes };
}

export function fakePoll(question: string, options: string[], changes: Partial<Poll> = {}): Poll {
  return {
    id: crypto.randomUUID(),
    projectKey: null,
    noteId: null,
    question,
    description: "",
    multiple: false,
    anonymous: false,
    open: false,
    author: jane,
    createdAt: new Date().toISOString(),
    closesAt: null,
    closed: false,
    options: options.map((text) => fakeOption(text)),
    voterCount: 0,
    mine: [],
    outcome: null,
    mayEdit: true,
    ...changes,
  };
}

function vote(poll: Poll, me: Person, optionIds: string[]) {
  for (const option of poll.options) {
    const others = option.voters.filter(({ id }) => id !== me.id);
    option.voters = others;
    if (optionIds.includes(option.id)) {
      option.voters = [...others, me];
    }
    option.votes = option.voters.length;
  }
  poll.mine = optionIds;
  const voters = poll.options.flatMap((option) => option.voters.map(({ id }) => id));
  poll.voterCount = new Set(voters).size;
}

function changeOption(poll: Poll, method: string, id: string | undefined, body: unknown) {
  if (method === "POST") {
    poll.options.push(fakeOption((body as { text: string }).text));
  }
  if (method === "DELETE") {
    poll.options = poll.options.filter((option) => option.id !== id);
  }
  const option = poll.options.find((one) => one.id === id);
  if (method === "PATCH" && option) {
    option.text = (body as { text: string }).text;
  }
}

function changeOutcome(poll: Poll, me: Person, method: string, body: unknown) {
  poll.outcome = null;
  poll.closed = method === "PUT";
  if (method === "PUT") {
    const outcome = body as PollOutcomeInput;
    poll.outcome = { ...outcome, by: me, at: new Date().toISOString() };
  }
}

function change(poll: Poll, me: Person, method: string, parts: string[], body: unknown) {
  const [part, id, below] = parts;
  const option = poll.options.find((one) => one.id === id);
  if (below === "arguments" && option) {
    const input = body as PollArgumentInput;
    option.arguments.push({ id: crypto.randomUUID(), author: me, ...input });
  } else if (part === "options") {
    changeOption(poll, method, id, body);
  }
  if (part === "arguments") {
    for (const one of poll.options) {
      one.arguments = one.arguments.filter((argument) => argument.id !== id);
    }
  }
  if (part === "votes") {
    vote(poll, me, (body as { optionIds: string[] }).optionIds);
  }
  if (part === "outcome") {
    changeOutcome(poll, me, method, body);
  }
  if (!part && method === "PATCH") {
    Object.assign(poll, body as UpdatePollInput);
  }
}

// Handles everything below /api/polls, and the decisions of a project.
export function pollsResponse(
  state: FakePollsState,
  me: Person,
  url: string,
  method: string,
  body: unknown,
) {
  const key = /^\/api\/projects\/([^/]+)\/decisions$/.exec(url)?.[1];
  if (key && method === "GET") {
    return Response.json(state.polls.filter(({ projectKey }) => projectKey === key));
  }
  if (key) {
    const { question, options, description = "" } = body as CreateDecisionInput;
    const made = fakePoll(question, options, { projectKey: key, open: true, description });
    state.polls.unshift(made);
    return Response.json(made, { status: 201 });
  }
  if (url === "/api/polls") {
    const { noteId, poll } = body as { noteId: string; poll: CreatePollInput };
    const made = fakePoll(poll.question, poll.options, { noteId });
    state.polls.push(made);
    return Response.json(made, { status: 201 });
  }
  if (!url.startsWith("/api/polls/")) {
    return undefined;
  }
  const [id, ...parts] = url.slice("/api/polls/".length).split("/");
  const poll = state.polls.find((one) => one.id === id);
  if (!poll) {
    return Response.json({ message: "This poll isn't here" }, { status: 404 });
  }
  if (method === "DELETE" && parts.length === 0) {
    state.polls = state.polls.filter((one) => one !== poll);
    return new Response(null, { status: 204 });
  }
  change(poll, me, method, parts, body);
  return Response.json(poll);
}
