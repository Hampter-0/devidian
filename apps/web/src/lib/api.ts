export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    // Machine-readable reason, e.g. Better Auth's INVALID_CODE.
    readonly code?: string,
  ) {
    super(message);
  }
}

interface ErrorBody {
  message?: string;
  code?: string;
}

function stringOrUndefined(value: unknown) {
  if (typeof value === "string") {
    return value;
  }
  return undefined;
}

async function errorBody(response: Response): Promise<ErrorBody> {
  try {
    const body = (await response.json()) as { message?: unknown; code?: unknown };
    return { message: stringOrUndefined(body.message), code: stringOrUndefined(body.code) };
  } catch {
    return {};
  }
}

export async function apiFetch(path: string, method = "GET", body?: unknown) {
  const init: RequestInit = { method, credentials: "include" };
  if (body instanceof Blob) {
    init.headers = { "content-type": body.type };
    init.body = body;
  } else if (body !== undefined) {
    init.headers = { "content-type": "application/json" };
    init.body = JSON.stringify(body);
  }

  const response = await fetch(path, init);
  if (!response.ok) {
    const { message, code } = await errorBody(response);
    throw new ApiError(
      response.status,
      message ?? `Request failed with status ${String(response.status)}`,
      code,
    );
  }
  return response;
}
