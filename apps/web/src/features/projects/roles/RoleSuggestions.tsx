import { PROJECT_COLORS, type ProjectRole } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { showToast } from "../../../components/ui/toasts.js";
import { saveRole } from "./roles.api.js";

const USUAL = ["Scrum master", "Product owner", "Note taker", "Tech lead", "Designer", "Tester"];

// Roles many teams have, to add with one click.
export function RoleSuggestions({ roles }: { roles: ProjectRole[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const taken = new Set(roles.map(({ name }) => name.toLowerCase()));
  const left = USUAL.filter((name) => !taken.has(name.toLowerCase()));

  async function add(name: string) {
    const color = PROJECT_COLORS[USUAL.indexOf(name) % PROJECT_COLORS.length] ?? "#7c5cff";
    setPending(true);
    try {
      await saveRole({ name, color });
      await router.invalidate();
    } catch {
      showToast("Could not add the role. Try again.");
    }
    setPending(false);
  }

  if (left.length === 0) {
    return null;
  }
  return (
    <div role="group" aria-label="Suggested roles" className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-text-muted">Suggestions</span>
      {left.map((name) => (
        <Button
          key={name}
          variant="secondary"
          size="sm"
          disabled={pending}
          onClick={() => void add(name)}
        >
          <Plus />
          {name}
        </Button>
      ))}
    </div>
  );
}
