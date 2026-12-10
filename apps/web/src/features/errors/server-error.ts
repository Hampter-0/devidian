import { ApiError } from "../../lib/api.js";

// 502-504 come from the dev proxy or a load balancer when the API is down; fetch throws a TypeError when offline.
export function isServerUnreachable(error: unknown) {
  if (error instanceof ApiError) {
    return error.status >= 502 && error.status <= 504;
  }
  return error instanceof TypeError;
}
