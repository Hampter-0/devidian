import type { InvitePreview, Workspace } from "@devidian/shared";
import { Link, useRouter } from "@tanstack/react-router";
import { Alert } from "../../../components/ui/Alert.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { GitHubButton } from "../../../components/ui/GitHubButton.js";
import { OrDivider } from "../../../components/ui/OrDivider.js";
import { joinWithGitHub } from "../../auth/github.api.js";
import { joinErrorMessage } from "../join-errors.js";
import { JoinForm } from "./JoinForm.js";

interface JoinPageProps {
  workspace: Workspace;
  token: string;
  github: boolean;
  invite?: InvitePreview;
  error?: string;
}

function InvalidInvite({ workspace }: { workspace: Workspace }) {
  return (
    <CenteredPage title="Invite not valid" logoUrl={workspace.logoUrl}>
      <div className="space-y-5">
        <p className="text-sm text-text-muted">
          This link was already used, taken back or has expired. Ask the person who invited you for
          a new one, or register again.
        </p>
        <Link
          to="/login"
          className="block text-center text-sm text-obsidian-300 hover:text-obsidian-100"
        >
          Go to sign in
        </Link>
      </div>
    </CenteredPage>
  );
}

export function JoinPage({ workspace, token, github, invite, error }: JoinPageProps) {
  const router = useRouter();

  if (!invite) {
    return <InvalidInvite workspace={workspace} />;
  }

  const errorMessage = joinErrorMessage(error, invite);
  let description = "Create your account to accept the invite.";
  if (invite.selfRegistered) {
    description = "Your email address is confirmed. Now create your account.";
  }

  return (
    <CenteredPage
      title={`Join ${invite.workspaceName}`}
      description={description}
      logoUrl={workspace.logoUrl}
    >
      <div className="space-y-5">
        {errorMessage && <Alert>{errorMessage}</Alert>}
        {github && (
          <>
            <GitHubButton start={() => joinWithGitHub(token)} />
            <OrDivider />
          </>
        )}
        <JoinForm
          token={token}
          invite={invite}
          onJoined={() => {
            void router.navigate({ to: "/" });
          }}
        />
      </div>
    </CenteredPage>
  );
}
