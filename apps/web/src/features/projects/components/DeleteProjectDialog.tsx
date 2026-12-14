import type { Project } from "@devidian/shared";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { deleteProject } from "../projects.api.js";

export function DeleteProjectDialog({ project }: { project: Project }) {
  const router = useRouter();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setPending(true);
    setFailed(false);
    try {
      await deleteProject(project.key);
      setOpen(false);
      await navigate({ to: "/" });
      await router.invalidate();
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={`Delete ${project.name}?`}
      description="This removes the project and everything in it for everyone. This can't be undone."
      trigger={<Button variant="danger">Delete project</Button>}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              setOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button variant="danger" disabled={pending} onClick={() => void confirm()}>
            Delete
          </Button>
        </>
      }
    >
      {failed && <Alert>Could not delete {project.name}. Only its creator or an admin can.</Alert>}
    </Dialog>
  );
}
