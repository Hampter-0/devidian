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
  { to: "/my-tasks/calendar", label: "Calendar" },
];

function MyTasksLayout() {
  return (
    <>
      <PageHeader title="My tasks" />
      <TabLinks label="My tasks" tabs={tabs} />
      <div className="py-8 has-data-fill-page:flex has-data-fill-page:min-h-0 has-data-fill-page:flex-1 has-data-fill-page:flex-col has-data-fill-page:pb-0">
        <Outlet />
      </div>
    </>
  );
}
