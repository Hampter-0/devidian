import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { GitHubIcon } from "../../../components/ui/GitHubIcon.js";
import { signInWithGitHub } from "../github.api.js";

export function GitHubButton({ returnTo }: { returnTo: string }) {
  const [pending, setPending] = useState(false);

  function handleClick() {
    setPending(true);
    signInWithGitHub(returnTo).catch(() => {
      setPending(false);
    });
  }

  return (
    <Button
      variant="secondary"
      size="lg"
      className="w-full"
      disabled={pending}
      onClick={handleClick}
    >
      <GitHubIcon />
      Continue with GitHub
    </Button>
  );
}
