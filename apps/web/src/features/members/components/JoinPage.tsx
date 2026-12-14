import type { InvitePreview, Workspace } from "@devidian/shared";
import { Link, useRouter } from "@tanstack/react-router";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { JoinForm } from "./JoinForm.js";

interface JoinPageProps {
  workspace: Workspace;
  token: string;
  invite?: InvitePreview;
}

export function JoinPage({ workspace, token, invite }: JoinPageProps) {
  const router = useRouter();

  if (!invite) {
    return (
      <CenteredPage title="Invite not valid" logoUrl={workspace.logoUrl}>
        <div className="space-y-5">
          <p className="text-sm text-text-muted">
            This invite was already used, revoked or has expired. Ask the person who invited you for
            a new one.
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

  return (
    <CenteredPage
      title={`Join ${invite.workspaceName}`}
      description="Create your account to accept the invite."
      logoUrl={workspace.logoUrl}
    >
      <JoinForm
        token={token}
        invite={invite}
        onJoined={() => {
          void router.navigate({ to: "/" });
        }}
      />
    </CenteredPage>
  );
}
