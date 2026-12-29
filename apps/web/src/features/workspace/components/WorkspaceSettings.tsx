import type { Workspace } from "@devidian/shared";
import { Card } from "../../../components/ui/Card.js";
import { squareIcon } from "../square-icon.js";
import { AccentForm } from "./AccentForm.js";
import { BrandImageForm } from "./BrandImageForm.js";
import { WorkspaceNameForm } from "./WorkspaceNameForm.js";

export function WorkspaceSettings({ workspace }: { workspace: Workspace }) {
  const { name, logoUrl, iconUrl, accent } = workspace;
  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Workspace</h2>
        <p className="text-sm text-text-muted">
          How your company looks in the app, on the sign-in page and in emails.
        </p>
      </div>
      <Card className="space-y-6">
        <WorkspaceNameForm name={name} />
        <div className="border-t border-border" />
        <BrandImageForm
          kind="logo"
          url={logoUrl}
          hint="PNG, JPG, WebP or SVG, up to 2 MB. A square image works best."
        />
        <div className="border-t border-border" />
        <BrandImageForm
          kind="icon"
          url={iconUrl}
          fallback={logoUrl}
          prepare={squareIcon}
          hint="For the browser tab, notifications and the installed app. Without one, the tab shows your logo."
        />
        <div className="border-t border-border" />
        <AccentForm accent={accent} />
      </Card>
    </section>
  );
}
