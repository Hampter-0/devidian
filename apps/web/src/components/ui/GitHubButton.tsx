import { useState } from "react";
import { Button } from "./Button.js";
import { GitHubIcon } from "./GitHubIcon.js";

export function GitHubButton({ start }: { start: () => Promise<void> }) {
  const [pending, setPending] = useState(false);

  function handleClick() {
    setPending(true);
    start().catch(() => {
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
