import type { Member, Project, Team } from "@devidian/shared";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { ApiError } from "../../../lib/api.js";
import { getProject, setProjectAccess } from "../projects.api.js";
import { ProjectAccessFields } from "./ProjectAccessFields.js";

interface ProjectAccessFormProps {
  project: Project;
  teams: Team[];
  members: Member[];
}

function failureMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 400) {
    return "Keep at least one person or team.";
  }
  return "Could not save who has access. Try again.";
}

function ids(form: HTMLFormElement, name: string) {
  return new FormData(form).getAll(name).map(String);
}

export function ProjectAccessForm({ project, teams, members }: ProjectAccessFormProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const memberIds = ids(event.currentTarget, "memberIds");
    const teamIds = ids(event.currentTarget, "teamIds");
    setPending(true);
    setFailure(undefined);
    try {
      await setProjectAccess(project.key, { memberIds, teamIds });
      // Taking yourself off the project hides it from you, so leave the page.
      if (!(await getProject(project.key))) {
        await navigate({ to: "/" });
      }
      await router.invalidate();
    } catch (error) {
      setFailure(failureMessage(error));
    }
    setPending(false);
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <ProjectAccessFields
        teams={teams}
        people={members}
        teamIds={project.teamIds}
        memberIds={project.memberIds}
      />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" disabled={pending}>
        Save access
      </Button>
    </form>
  );
}
