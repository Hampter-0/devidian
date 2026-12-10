import type { Workspace } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { ResetPasswordForm } from "./ResetPasswordForm.js";

interface ResetPasswordPageProps {
  workspace: Workspace;
  token?: string;
}

type Status = "form" | "done" | "invalid";

const linkClass = "block text-center text-sm text-obsidian-300 hover:text-obsidian-100";

export function ResetPasswordPage({ workspace, token }: ResetPasswordPageProps) {
  const [status, setStatus] = useState<Status>("form");
  const logoUrl = workspace.logoUrl;

  if (status === "done") {
    return (
      <CenteredPage title="Password changed" logoUrl={logoUrl}>
        <div className="space-y-5">
          <p className="text-sm text-text-muted">
            Your password was changed and you were signed out everywhere. Sign in with your new
            password.
          </p>
          <Link to="/login" className={linkClass}>
            Go to sign in
          </Link>
        </div>
      </CenteredPage>
    );
  }

  if (!token || status === "invalid") {
    return (
      <CenteredPage title="Link expired" logoUrl={logoUrl}>
        <div className="space-y-5">
          <p className="text-sm text-text-muted">
            This reset link is invalid or has expired. Request a new one to continue.
          </p>
          <Link to="/forgot-password" className={linkClass}>
            Request a new link
          </Link>
        </div>
      </CenteredPage>
    );
  }

  return (
    <CenteredPage title="Choose a new password" logoUrl={logoUrl}>
      <ResetPasswordForm
        token={token}
        onDone={() => {
          setStatus("done");
        }}
        onInvalidToken={() => {
          setStatus("invalid");
        }}
      />
    </CenteredPage>
  );
}
