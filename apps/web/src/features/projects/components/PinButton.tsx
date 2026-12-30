import type { Project } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Pin, PinOff } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { setProjectPinned } from "../projects.api.js";

export function PinButton({ project }: { project: Project }) {
  const router = useRouter();

  async function toggle() {
    await setProjectPinned(project.key, !project.pinned);
    await router.invalidate();
  }

  if (project.pinned) {
    return (
      <Button variant="ghost" size="sm" onClick={() => void toggle()}>
        <PinOff />
        <span className="max-sm:sr-only">Unpin</span>
      </Button>
    );
  }
  return (
    <Button variant="ghost" size="sm" onClick={() => void toggle()}>
      <Pin />
      <span className="max-sm:sr-only">Pin</span>
    </Button>
  );
}
