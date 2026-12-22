import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { TabLinks, type TabLink } from "../../components/ui/TabLinks.js";

export const Route = createFileRoute("/_app/inbox")({
  staticData: { title: "Inbox" },
  component: InboxLayout,
});

const tabs: TabLink[] = [
  { to: "/inbox/$view", params: { view: "activity" }, label: "Activity" },
  { to: "/inbox/$view", params: { view: "bookmarks" }, label: "Bookmarks" },
  { to: "/inbox/$view", params: { view: "archive" }, label: "Archive" },
  { to: "/inbox/$view", params: { view: "mentions" }, label: "@Mentioned" },
];

function InboxLayout() {
  return (
    <>
      <PageHeader title="Inbox" />
      <TabLinks label="Inbox" tabs={tabs} />
      <Outlet />
    </>
  );
}
