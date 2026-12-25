import type { Person, ProjectRole } from "@devidian/shared";

export interface FakeRolesState {
  projectRoles: ProjectRole[];
  // Role ids by person, for every project alike.
  givenRoles: Record<string, string[]>;
}

export function fakeRole(name: string): ProjectRole {
  return { id: crypto.randomUUID(), name, color: "#22c55e" };
}

function saveRole(state: FakeRolesState, id: string | undefined, input: Partial<ProjectRole>) {
  const same = ({ name }: ProjectRole) => name.toLowerCase() === input.name?.toLowerCase();
  if (state.projectRoles.some((role) => role.id !== id && same(role))) {
    return Response.json({ message: "There is already a role with that name" }, { status: 409 });
  }
  const role = { ...fakeRole(""), ...input };
  if (!id) {
    state.projectRoles = [...state.projectRoles, role];
    return Response.json(role, { status: 201 });
  }
  state.projectRoles = state.projectRoles.map((old) => {
    if (old.id !== id) {
      return old;
    }
    return { ...old, ...input };
  });
  return Response.json({ ...role, id });
}

// Project roles, and who has which in a project.
export function rolesResponse(
  state: FakeRolesState,
  members: Person[],
  url: string,
  method: string,
  body: unknown,
) {
  const people = members.map(({ id, name, image }) => ({
    id,
    name,
    image,
    roleIds: state.givenRoles[id] ?? [],
  }));
  if (/^\/api\/projects\/[^/]+\/people$/.test(url)) {
    return Response.json(people);
  }
  const [, userId] = /\/people\/([^/]+)\/roles$/.exec(url) ?? [];
  if (userId) {
    const { roleIds } = body as { roleIds: string[] };
    state.givenRoles = { ...state.givenRoles, [userId]: roleIds };
    return Response.json({ ...people.find(({ id }) => id === userId), roleIds });
  }
  if (!url.startsWith("/api/project-roles")) {
    return undefined;
  }
  if (method === "GET") {
    return Response.json(state.projectRoles);
  }
  const id = url.split("/")[3];
  if (method === "DELETE") {
    state.projectRoles = state.projectRoles.filter((role) => role.id !== id);
    return new Response(null, { status: 204 });
  }
  return saveRole(state, id, body as Partial<ProjectRole>);
}
