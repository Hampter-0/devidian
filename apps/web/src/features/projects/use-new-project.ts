import type { Project } from "@devidian/shared";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import type { z } from "zod";
import { ApiError } from "../../lib/api.js";
import { fieldErrors, type FieldErrors } from "../../lib/form.js";

// Makes a project from a form and opens it.
export function useNewProject() {
  const router = useRouter();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  function reset() {
    setErrors({});
    setFailed(false);
  }

  async function submit<Input>(
    parsed: z.ZodSafeParseResult<Input>,
    make: (input: Input) => Promise<Project>,
    onDone: () => void,
  ) {
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    reset();
    setPending(true);
    try {
      const project = await make(parsed.data);
      onDone();
      await navigate({ to: "/projects/$key", params: { key: project.key } });
      await router.invalidate();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ key: "Another project already uses this key." });
      } else {
        setFailed(true);
      }
    }
    setPending(false);
  }

  return { errors, failed, pending, submit, reset };
}
