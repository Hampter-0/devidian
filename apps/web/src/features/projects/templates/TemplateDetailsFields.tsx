import type { ProjectTemplate } from "@devidian/shared";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { FormField } from "../../../components/ui/FormField.js";
import type { FieldErrors } from "../../../lib/form.js";

interface TemplateDetailsFieldsProps {
  defaults?: Partial<Pick<ProjectTemplate, "name" | "description" | "shared">>;
  errors: FieldErrors;
}

export function TemplateDetailsFields({ defaults, errors }: TemplateDetailsFieldsProps) {
  return (
    <>
      <FormField
        label="Template name"
        name="name"
        placeholder="Website project"
        defaultValue={defaults?.name}
        error={errors.name}
      />
      <FormField
        label="Description"
        name="description"
        placeholder="What it is for"
        defaultValue={defaults?.description}
        error={errors.description}
      />
      <div className="space-y-1">
        <Checkbox
          label="Everyone in the workspace can use it"
          name="shared"
          defaultChecked={defaults?.shared}
        />
        <p className="pl-6.5 text-sm text-text-muted">
          They then see everything in it, also when they can't see the project it comes from.
        </p>
      </div>
    </>
  );
}
