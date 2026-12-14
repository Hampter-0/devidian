import type { Project } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Button } from "../../../components/ui/Button.js";
import { updateProject } from "../projects.api.js";

export function ArchiveProjectButton({ project }: { project: Project }) {
  const router = useRouter();

  async function toggle() {
    await updateProject(project.key, { archived: !project.archived });
    await router.invalidate();
  }

  let label = "Archive project";
  if (project.archived) {
    label = "Restore";
  }
  return (
    <Button variant="secondary" onClick={() => void toggle()}>
      {label}
    </Button>
  );
}
