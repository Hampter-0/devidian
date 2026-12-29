import type { SessionUser } from "@devidian/shared";
import type { ApiClient } from "./api-client.js";
import type { Toolbox } from "./toolbox.js";

export interface ToolParts {
  tools: Toolbox;
  api: ApiClient;
  // Whose token it is.
  me: SessionUser;
  appUrl: string;
}
