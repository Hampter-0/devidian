import { z } from "zod";

export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const [field, messages] of Object.entries(z.flattenError(error).fieldErrors)) {
    errors[field] = (messages as string[] | undefined)?.[0];
  }
  return errors;
}

export function formValues(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form));
}
