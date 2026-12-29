import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { reasonOf } from "../../../lib/api.js";
import { goToPage } from "../../../lib/go-to-page.js";
import { Alert } from "../Alert.js";
import { Button } from "../Button.js";
import { GitHubIcon } from "../GitHubIcon.js";
import { startGithubAccount } from "./code-accounts.api.js";

export function GithubAccountButton() {
  const { pathname } = useLocation();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function start() {
    setPending(true);
    setFailure(undefined);
    try {
      goToPage(await startGithubAccount(pathname));
    } catch (error) {
      setFailure(reasonOf(error));
      setPending(false);
    }
  }

  return (
    <>
      {failure && <Alert>{failure}</Alert>}
      <Button disabled={pending} onClick={() => void start()}>
        <GitHubIcon />
        Connect my GitHub account
      </Button>
    </>
  );
}
