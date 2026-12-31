import type { Invite, InvitePreview, Member } from "@devidian/shared";

export interface FakeMembersState {
  members: Member[];
  invites: Invite[];
  invitePreview?: InvitePreview;
  inviteUrl: string;
}

export const validInviteToken = "valid-invite-token";

export function fakeMember(name: string, role: Member["role"]): Member {
  const slug = name.toLowerCase().replace(/\s+/g, ".");
  return {
    id: crypto.randomUUID(),
    name,
    email: `${slug}@example.com`,
    image: null,
    role,
    createdAt: new Date(),
  };
}

export function fakeMembersState(): FakeMembersState {
  return { members: [], invites: [], inviteUrl: `http://localhost/join/${validInviteToken}` };
}

function createInvite(state: FakeMembersState, body: unknown) {
  const { email, role, teamIds, maxUses } = body as Pick<Invite, "role" | "teamIds" | "maxUses"> & {
    email?: string;
  };
  const invite: Invite = {
    id: `invite-${String(state.invites.length + 1)}`,
    email: email ?? null,
    role,
    invitedBy: "Jane Doe",
    selfRegistered: false,
    teamIds,
    maxUses,
    uses: 0,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  };
  state.invites.push(invite);
  return Response.json(
    { invite, url: state.inviteUrl, emailSent: Boolean(email) },
    { status: 201 },
  );
}

export const temporaryPassword = "abcd-efgh-jkmn-pqrs";

function addUser(state: FakeMembersState, body: unknown) {
  const { name, email, role } = body as { name: string; email: string; role: Member["role"] };
  const member: Member = {
    id: `id-${email}`,
    name,
    email,
    image: null,
    role,
    createdAt: new Date(),
  };
  state.members.push(member);
  return Response.json({ member, temporaryPassword }, { status: 201 });
}

function joinResponse(state: FakeMembersState, url: string, method: string) {
  const path = url.replace(/\/github$/, "");
  if (!path.endsWith(`/${validInviteToken}`) || !state.invitePreview) {
    return Response.json({ message: "This invite is no longer valid." }, { status: 404 });
  }
  if (url.endsWith("/github")) {
    return new Response(null, { status: 204 });
  }
  if (method === "POST") {
    return Response.json({ ok: true }, { status: 201 });
  }
  return Response.json(state.invitePreview);
}

function withRole(member: Member, id: string | undefined, role: Member["role"]) {
  if (member.id !== id) {
    return member;
  }
  return { ...member, role };
}

function withoutId<T extends { id: string }>(items: T[], url: string) {
  const id = url.split("/").pop();
  return items.filter((item) => item.id !== id);
}

export function membersResponse(
  state: FakeMembersState,
  url: string,
  method: string,
  body: unknown,
) {
  if (url.startsWith("/api/join/")) {
    return joinResponse(state, url, method);
  }
  if (url === "/api/members" && method === "POST") {
    return addUser(state, body);
  }
  if (url === "/api/members") {
    return Response.json(state.members);
  }
  if (url.startsWith("/api/members/") && method === "PATCH") {
    const { role } = body as { role: Member["role"] };
    const id = url.split("/").pop();
    state.members = state.members.map((m) => withRole(m, id, role));
    return new Response(null, { status: 204 });
  }
  if (url.startsWith("/api/members/") && method === "DELETE") {
    state.members = withoutId(state.members, url);
    return new Response(null, { status: 204 });
  }
  if (url === "/api/invites" && method === "POST") {
    return createInvite(state, body);
  }
  if (url === "/api/invites") {
    return Response.json(state.invites);
  }
  if (url.startsWith("/api/invites/") && method === "DELETE") {
    state.invites = withoutId(state.invites, url);
    return new Response(null, { status: 204 });
  }
  return undefined;
}
