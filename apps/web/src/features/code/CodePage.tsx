import type { ProjectCode } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Segments } from "../../components/ui/Segments.js";
import { showProblem } from "../../components/ui/toasts.js";
import { cn } from "../../lib/cn.js";
import { BranchList } from "./BranchList.js";
import { CommitsTab } from "./CommitsTab.js";
import { PullList } from "./PullList.js";
import { refreshRepository } from "./repositories.api.js";

type Tab = "pulls" | "branches" | "commits";
const TABS: { value: Tab; label: string }[] = [
  { value: "pulls", label: "Pull requests" },
  { value: "branches", label: "Branches" },
  { value: "commits", label: "Commits" },
];

interface CodePageProps {
  projectKey: string;
  code: ProjectCode;
}

export function CodePage({ projectKey, code }: CodePageProps) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pulls");
  const [refreshing, setRefreshing] = useState(false);
  const { repositories } = code;

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all(repositories.map(({ id }) => refreshRepository(projectKey, id)));
    } catch {
      showProblem("Could not refresh the repositories");
    }
    await router.invalidate();
    setRefreshing(false);
  }

  return (
    <div className="max-w-4xl space-y-6 px-6 md:px-10">
      <div className="flex flex-wrap items-center gap-3">
        <Segments label="Code" value={tab} options={TABS} onChange={setTab} />
        <ul
          aria-label="Repositories"
          className="order-last flex min-w-0 basis-full flex-wrap gap-x-3 text-sm text-text-muted sm:order-none sm:flex-1 sm:basis-0"
        >
          {repositories.map(({ id, path, url }) => (
            <li key={id} className="min-w-0 truncate">
              <a href={url} target="_blank" rel="noreferrer" className="hover:text-text">
                {path}
              </a>
            </li>
          ))}
        </ul>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh"
          className="ml-auto"
          disabled={refreshing}
          onClick={() => void refresh()}
        >
          <RefreshCw className={cn(refreshing && "animate-spin")} />
        </Button>
      </div>
      {repositories.map(
        ({ id, path, problem }) =>
          problem && (
            <Alert key={id}>
              {path}: {problem}
            </Alert>
          ),
      )}
      {tab === "pulls" && <PullList projectKey={projectKey} code={code} />}
      {tab === "branches" && <BranchList code={code} />}
      {tab === "commits" && <CommitsTab projectKey={projectKey} code={code} />}
    </div>
  );
}
