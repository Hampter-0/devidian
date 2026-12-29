import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { GitBranch } from "lucide-react";
import { getProjectCode } from "../../components/ui/code/code.api.js";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { CodePage } from "../../features/code/CodePage.js";
import { useLiveChanges } from "../../lib/live/use-live-changes.js";

export const Route = createFileRoute("/_app/projects/$key/code")({
  staticData: { title: "Code" },
  loader: ({ params }) => getProjectCode(params.key),
  component: ProjectCodePage,
});

function ProjectCodePage() {
  const { key } = Route.useParams();
  const code = Route.useLoaderData();
  const router = useRouter();
  const projectKey = key.toUpperCase();
  useLiveChanges(`project:${projectKey}`, () => void router.invalidate());

  if (code.repositories.length === 0) {
    return (
      <EmptyState
        icon={<GitBranch />}
        title="No repository yet"
        description="Connect one on GitHub or GitLab to see its branches, pull requests and commits here and on your tasks."
        action={
          <Link
            to="/projects/$key/settings"
            params={{ key }}
            className="text-sm font-medium text-obsidian-300 hover:underline"
          >
            Connect one in the settings
          </Link>
        }
      />
    );
  }
  return <CodePage projectKey={projectKey} code={code} />;
}
