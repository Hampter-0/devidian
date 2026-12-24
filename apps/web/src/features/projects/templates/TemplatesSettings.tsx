import type { Member, ProjectTemplate, Team } from "@devidian/shared";
import { LayoutTemplate } from "lucide-react";
import { useState } from "react";
import { Card } from "../../../components/ui/Card.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { NewProjectDialog } from "../components/NewProjectDialog.js";
import { TemplateRow } from "./TemplateRow.js";

interface TemplatesSettingsProps {
  templates: ProjectTemplate[];
  teams: Team[];
  // Everyone except yourself.
  people: Member[];
}

export function TemplatesSettings({ templates, teams, people }: TemplatesSettingsProps) {
  const [used, setUsed] = useState<string>();
  if (templates.length === 0) {
    return (
      <EmptyState
        icon={<LayoutTemplate />}
        title="No templates yet"
        description="Choose Save as template in the settings of a project to start other projects with what it has."
      />
    );
  }

  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Project templates</h2>
        <p className="text-sm text-text-muted">
          Save one from the settings of a project, then start new projects with it.
        </p>
      </div>
      <Card className="p-0">
        <ul aria-label="Templates" className="divide-y divide-border">
          {templates.map((template) => (
            <TemplateRow
              key={template.id}
              template={template}
              onUse={() => {
                setUsed(template.id);
              }}
            />
          ))}
        </ul>
      </Card>
      {used && (
        <NewProjectDialog
          key={used}
          teams={teams}
          people={people}
          templateId={used}
          controls={{
            open: true,
            onOpenChange: () => {
              setUsed(undefined);
            },
          }}
        />
      )}
    </section>
  );
}
