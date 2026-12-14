import { z } from "zod";

export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const [field, messages] of Object.entries(z.flattenError(error).fieldErrors)) {
    errors[field] = (messages as string[] | undefined)?.[0];
  }
  return errors;
}

// Fields listed in `lists` can have several values, such as a group of checkboxes.
export function formValues(form: HTMLFormElement, lists: string[] = []) {
  const data = new FormData(form);
  const values: Record<string, unknown> = Object.fromEntries(data);
  for (const name of lists) {
    values[name] = data.getAll(name);
  }
  return values;
}
