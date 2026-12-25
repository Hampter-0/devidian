import { apiFetch } from "../../lib/api.js";
import { useServerCopy } from "../../lib/live/use-server-copy.js";

export interface CardImages {
  // Whether cards without a choice of their own show their newest image.
  shown: boolean;
  // Chooses for the whole board; My tasks has no such choice.
  setAll?: (shown: boolean) => Promise<void>;
}

interface CardImagesInput {
  projectKey: string;
  // Unknown outside a project's board.
  initial?: boolean;
  attempt: (action: () => Promise<void>) => Promise<void>;
}

export function useCardImages({ projectKey, initial, attempt }: CardImagesInput): CardImages {
  const [shown, setShown] = useServerCopy(initial ?? false);
  if (initial === undefined) {
    return { shown };
  }
  return {
    shown,
    setAll: (next) =>
      attempt(async () => {
        setShown(next);
        try {
          const url = `/api/projects/${encodeURIComponent(projectKey)}`;
          await apiFetch(url, "PATCH", { cardImages: next });
        } catch (error) {
          setShown(shown);
          throw error;
        }
      }),
  };
}
