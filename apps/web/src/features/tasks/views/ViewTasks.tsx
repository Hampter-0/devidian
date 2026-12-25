import type { ViewLayout } from "@devidian/shared";
import { TaskCalendar } from "../calendar/TaskCalendar.js";
import { TaskBoard } from "../components/TaskBoard.js";
import { TaskList } from "../components/TaskList.js";
import { listAllTasks } from "./views.api.js";
import type { TaskViewProps } from "../use-task-view.js";

const LAYOUTS = { list: TaskList, board: TaskBoard, calendar: TaskCalendar };

async function reload() {
  return (await listAllTasks("all")).tasks;
}

export function ViewTasks({ look, ...props }: TaskViewProps & { look: ViewLayout }) {
  const Layout = LAYOUTS[look];
  return <Layout {...props} across optionsName={`views:${look}`} reload={reload} />;
}
