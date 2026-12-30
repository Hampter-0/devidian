import { stickyBoardsSchema } from "@devidian/shared";
import { z } from "zod";
import { projectInput } from "./project-tools.js";
import {
  boardInput,
  boardLink,
  colorNames,
  openBoard,
  shownBoard,
  stickiesUrl,
} from "./sticky-board.js";
import type { ToolParts } from "./tool-parts.js";

export function addReadStickyTools({ tools, api, appUrl }: ToolParts) {
  tools.add(
    "list_sticky_boards",
    {
      title: "List sticky boards",
      description: "The boards with sticky notes of a project, and what its colours are called.",
      input: z.strictObject({ project: projectInput }),
    },
    async ({ project }) => {
      const { boards, colors } = await api.get(stickyBoardsSchema, stickiesUrl(project));
      return {
        boards: boards.map(({ id, name, noteCount }) => ({
          board: id,
          name,
          notes: noteCount,
          url: boardLink(appUrl, project, id),
        })),
        colors: colorNames(colors),
      };
    },
  );

  tools.add(
    "get_sticky_board",
    {
      title: "Open a sticky board",
      description: "The sticky notes on a board, by the section they are in.",
      input: z.strictObject({ project: projectInput, board: boardInput }),
    },
    async ({ project, board: wanted }) => {
      const { board } = await openBoard(api, project, wanted);
      return shownBoard(board, boardLink(appUrl, project, board.id));
    },
  );
}
