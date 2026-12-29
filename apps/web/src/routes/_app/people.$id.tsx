import { createFileRoute, getRouteApi, notFound } from "@tanstack/react-router";
import { UserX } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { useMessagePerson } from "../../features/chat/use-message-person.js";
import { ProfilePage } from "../../features/members/components/ProfilePage.js";
import { AssignedTasks } from "../../features/tasks/components/AssignedTasks.js";
import { listAllTasks } from "../../features/tasks/views/views.api.js";

export const Route = createFileRoute("/_app/people/$id")({
  staticData: { title: "Profile" },
  gcTime: 0,
  beforeLoad: ({ context }) => {
    if (context.user.role === "guest") {
      throw notFound();
    }
  },
  loader: async ({ params }) => {
    const { tasks } = await listAllTasks("incomplete");
    return tasks
      .filter(({ assignees }) => assignees.some(({ id }) => id === params.id))
      .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
  },
  component: Profile,
});

const app = getRouteApi("/_app");

function Profile() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const tasks = Route.useLoaderData();
  const { members, teams, projects } = app.useLoaderData();
  const message = useMessagePerson();
  const member = members.find((one) => one.id === id);
  if (!member) {
    return (
      <div className="py-8">
        <EmptyState
          icon={<UserX />}
          title="This person isn't here"
          description="They may have left the workspace."
        />
      </div>
    );
  }
  let onMessage: (() => void) | undefined;
  if (id !== user.id && member.role !== "guest") {
    onMessage = () => void message(id);
  }
  return (
    <ProfilePage
      key={id}
      member={member}
      teams={teams.filter(({ memberIds }) => memberIds.includes(id))}
      onMessage={onMessage}
    >
      <AssignedTasks
        tasks={tasks}
        projectNames={new Map(projects.map(({ key, name }) => [key, name]))}
      />
    </ProfilePage>
  );
}
