import { suggestProjectKey } from "@devidian/shared";
import { useState } from "react";
import { FormField } from "../../../components/ui/FormField.js";
import type { FieldErrors } from "../../../lib/form.js";

interface ProjectNameFieldsProps {
  defaultName?: string;
  errors: FieldErrors;
}

// The key follows the name until someone types one.
export function ProjectNameFields({ defaultName = "", errors }: ProjectNameFieldsProps) {
  const [name, setName] = useState(defaultName);
  const [ownKey, setOwnKey] = useState<string>();
  const key = ownKey ?? suggestProjectKey(name);
  let example = "KEY";
  if (key) {
    example = key;
  }
  return (
    <>
      <FormField
        label="Project name"
        name="name"
        placeholder="Mobile app"
        autoFocus
        value={name}
        onChange={(event) => {
          setName(event.target.value);
        }}
        error={errors.name}
      />
      <FormField
        label="Key"
        name="key"
        value={key}
        onChange={(event) => {
          setOwnKey(event.target.value.toUpperCase());
        }}
        maxLength={6}
        hint={`Tasks will be numbered ${example}-1, ${example}-2, ...`}
        error={errors.key}
      />
    </>
  );
}
