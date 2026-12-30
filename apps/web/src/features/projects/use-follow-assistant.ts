import type { AssistantWork } from "@devidian/shared";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useEffectEvent } from "react";
import { useFollowed } from "../../lib/live/use-watched-assistant.js";
import { useVisitors } from "../../lib/live/use-visitors.js";

const TASK_VIEWS = /\/(board|list|calendar|timeline)$/;

// Takes you to what the assistant you follow is busy with in this project, and on to what is next.
export function useFollowAssistant(projectKey: string) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: ({ location }) => location.pathname });
  const followed = useFollowed();
  const assistant = useVisitors(`project:${projectKey}`).find(({ id }) => id === followed);
  const work = assistant?.work;
  const part = assistant?.at?.part;

  const go = useEffectEvent((to: AssistantWork) => {
    const params = { key: projectKey };
    if ("note" in to) {
      const search = { note: to.note, view: to.view };
      void navigate({ to: "/projects/$key/vault", params, search });
      return;
    }
    if ("board" in to) {
      const search = { board: to.board };
      void navigate({ to: "/projects/$key/stickies", params, search });
      return;
    }
    if (TASK_VIEWS.test(pathname)) {
      void navigate({ to: ".", search: (before) => ({ ...before, task: to.task }) });
      return;
    }
    void navigate({ to: "/projects/$key/board", params, search: { task: to.task } });
  });

  const target = work && JSON.stringify(work);
  useEffect(() => {
    if (work) {
      go(work);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the same work comes in as a new object
  }, [target]);
  useEffect(() => {
    const element = part && document.querySelector(`[data-details] [data-part="${part}"]`);
    if (element) {
      element.scrollIntoView({ block: "nearest" });
    }
  }, [target, part]);
}
