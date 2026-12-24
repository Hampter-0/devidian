import type { ProjectTemplate } from "@devidian/shared";
import { useEffect, useState } from "react";
import { showProblem } from "../../../components/ui/toasts.js";
import { listTemplates } from "./templates.api.js";

// The templates this person can use, looked up each time they are wanted.
export function useTemplates(wanted: boolean) {
  const [templates, setTemplates] = useState<ProjectTemplate[]>([]);
  useEffect(() => {
    if (!wanted) {
      return;
    }
    listTemplates().then(setTemplates, () => {
      showProblem("Could not load the templates");
    });
  }, [wanted]);
  return templates;
}
