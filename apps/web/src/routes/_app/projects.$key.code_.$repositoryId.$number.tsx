import type { PullPage } from "@devidian/shared";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Alert } from "../../components/ui/Alert.js";
import { getPull, type PullPlace } from "../../features/code/pulls/pulls.api.js";
import { PullView } from "../../features/code/pulls/PullView.js";
import { ApiError, reasonOf } from "../../lib/api.js";

async function load(place: PullPlace): Promise<{ page?: PullPage; problem?: string }> {
  try {
    return { page: await getPull(place) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw notFound();
    }
    // GitHub or GitLab said no.
    if (error instanceof ApiError && error.status < 500) {
      return { problem: reasonOf(error) };
    }
    throw error;
  }
}

const placeOf = (params: { key: string; repositoryId: string; number: string }) => ({
  projectKey: params.key.toUpperCase(),
  repositoryId: params.repositoryId,
  number: Number(params.number),
});

export const Route = createFileRoute("/_app/projects/$key/code_/$repositoryId/$number")({
  staticData: { title: "Pull request" },
  loader: ({ params }) => load(placeOf(params)),
  component: PullRequestPage,
});

function PullRequestPage() {
  const params = Route.useParams();
  const { page, problem } = Route.useLoaderData();
  if (!page) {
    return (
      <div className="max-w-2xl px-6 md:px-10">
        <Alert>{problem}</Alert>
      </div>
    );
  }
  const { repositoryId, number } = params;
  return <PullView key={`${repositoryId} ${number}`} place={placeOf(params)} page={page} />;
}
