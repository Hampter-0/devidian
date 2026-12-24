import type { ProjectTemplate } from "@devidian/shared";
import { DateField } from "../../../components/ui/DateField.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { templateSummary } from "./template-summary.js";

interface TemplateFieldsProps {
  templates: ProjectTemplate[];
  template: ProjectTemplate | undefined;
  startDate: string;
  onTemplate: (id: string) => void;
  onStartDate: (day: string) => void;
}

const VARIABLE = "variable:";

// What was filled in for the variables of a template.
export function variableValues(form: HTMLFormElement) {
  const entries = [...new FormData(form)].flatMap(([name, value]) => {
    if (!name.startsWith(VARIABLE) || typeof value !== "string" || value.trim() === "") {
      return [];
    }
    return [[name.slice(VARIABLE.length), value.trim()]];
  });
  return Object.fromEntries(entries) as Record<string, string>;
}

export function TemplateFields(props: TemplateFieldsProps) {
  const { templates, template, startDate, onTemplate, onStartDate } = props;
  if (templates.length === 0) {
    return null;
  }
  return (
    <>
      <Select
        label="Start with"
        value={template?.id ?? ""}
        options={[
          { value: "", label: "An empty project" },
          ...templates.map(({ id, name }) => ({ value: id, label: name })),
        ]}
        hint={
          template && [template.description, templateSummary(template)].filter(Boolean).join(" — ")
        }
        onChange={(event) => {
          onTemplate(event.target.value);
        }}
      />
      {template && <DateField label="Start date" value={startDate} onChange={onStartDate} />}
      {template?.variables.map((name) => (
        <FormField
          key={`${template.id}-${name}`}
          label={name}
          name={`${VARIABLE}${name}`}
          maxLength={200}
          hint={`Goes where it says {{${name}}}`}
        />
      ))}
    </>
  );
}
