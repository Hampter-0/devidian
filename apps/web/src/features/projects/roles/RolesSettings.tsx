import type { ProjectRole } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { RoleDialog } from "./RoleDialog.js";
import { RoleRow } from "./RoleRow.js";
import { RoleSuggestions } from "./RoleSuggestions.js";

interface RolesSettingsProps {
  roles: ProjectRole[];
  canManage: boolean;
}

export function RolesSettings({ roles, canManage }: RolesSettingsProps) {
  const [adding, setAdding] = useState(false);
  return (
    <section className="mx-6 max-w-2xl space-y-4 md:mx-10">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-60 flex-1">
          <h2 className="font-medium">Project roles</h2>
          <p className="text-sm text-text-muted">
            What people do in a project. You give them in the settings of a project; they don't
            change what someone may do.
          </p>
        </div>
        {canManage && (
          <Button
            className="shrink-0"
            onClick={() => {
              setAdding(true);
            }}
          >
            <Plus />
            New role
          </Button>
        )}
      </div>
      {roles.length > 0 && (
        <Card className="p-0">
          <ul aria-label="Project roles" className="divide-y divide-border">
            {roles.map((role) => (
              <RoleRow key={role.id} role={role} canManage={canManage} />
            ))}
          </ul>
        </Card>
      )}
      {roles.length === 0 && <p className="text-sm text-text-muted">There are no roles yet.</p>}
      {canManage && <RoleSuggestions roles={roles} />}
      {adding && (
        <RoleDialog
          onClose={() => {
            setAdding(false);
          }}
        />
      )}
    </section>
  );
}
