import type { Workspace } from "@devidian/shared";
import { Card } from "../../../components/ui/Card.js";
import { WorkspaceLogoForm } from "./WorkspaceLogoForm.js";
import { WorkspaceNameForm } from "./WorkspaceNameForm.js";

export function WorkspaceSettings({ workspace }: { workspace: Workspace }) {
  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Workspace</h2>
        <p className="text-sm text-text-muted">Your company name and logo.</p>
      </div>
      <Card className="space-y-6">
        <WorkspaceNameForm name={workspace.name} />
        <div className="border-t border-border" />
        <WorkspaceLogoForm logoUrl={workspace.logoUrl} />
      </Card>
    </section>
  );
}
