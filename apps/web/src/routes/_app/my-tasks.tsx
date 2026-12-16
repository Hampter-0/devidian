import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { TabLinks, type TabLink } from "../../components/ui/TabLinks.js";

export const Route = createFileRoute("/_app/my-tasks")({
  staticData: { title: "My tasks" },
  component: MyTasksLayout,
});

const tabs: TabLink[] = [
  { to: "/my-tasks/list", label: "List" },
  { to: "/my-tasks/board", label: "Board" },
];

function MyTasksLayout() {
  return (
    <>
      <PageHeader title="My tasks" />
      <TabLinks label="My tasks" tabs={tabs} />
      <div className="py-8">
        <Outlet />
      </div>
    </>
  );
}
