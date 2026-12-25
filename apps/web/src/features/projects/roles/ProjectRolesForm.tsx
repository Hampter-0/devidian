import type { ProjectPerson, ProjectRole } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { PersonRoles } from "./PersonRoles.js";
import { setPersonRoles } from "./roles.api.js";

interface ProjectRolesFormProps {
  projectKey: string;
  roles: ProjectRole[];
  people: ProjectPerson[];
}

// Who does what in the project; saved as you tick.
export function ProjectRolesForm({ projectKey, roles, people }: ProjectRolesFormProps) {
  // What was changed here, by person, on top of what the page loaded.
  const [changed, setChanged] = useState<Record<string, string[]>>({});
  const [failed, setFailed] = useState(false);

  async function save(person: ProjectPerson, roleIds: string[]) {
    const before = changed[person.id] ?? person.roleIds;
    setFailed(false);
    setChanged((current) => ({ ...current, [person.id]: roleIds }));
    try {
      await setPersonRoles(projectKey, person.id, roleIds);
    } catch {
      setChanged((current) => ({ ...current, [person.id]: before }));
      setFailed(true);
    }
  }

  if (roles.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        There are no roles yet. An admin can add them under{" "}
        <Link to="/settings/roles" className="text-obsidian-400 hover:underline">
          Settings, Roles
        </Link>
        .
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <ul
        aria-label="Roles in this project"
        className="divide-y divide-border rounded-lg border border-border"
      >
        {people.map((person) => (
          <PersonRoles
            key={person.id}
            person={{ ...person, roleIds: changed[person.id] ?? person.roleIds }}
            roles={roles}
            onChange={(roleIds) => void save(person, roleIds)}
          />
        ))}
      </ul>
      {failed && <Alert>Could not save the roles. Try again.</Alert>}
    </div>
  );
}
