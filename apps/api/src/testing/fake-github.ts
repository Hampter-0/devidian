import { vi } from "vitest";

export interface GitHubUser {
  id: number;
  login: string;
  name: string;
  email: string;
  verified?: boolean;
}

function githubResponse(url: string, user: GitHubUser) {
  if (url.startsWith("https://github.com/login/oauth/access_token")) {
    return Response.json({
      access_token: "gho_test",
      token_type: "bearer",
      scope: "read:user,user:email",
    });
  }
  if (url === "https://api.github.com/user") {
    return Response.json({
      id: user.id,
      login: user.login,
      name: user.name,
      email: user.email,
      avatar_url: null,
    });
  }
  if (url === "https://api.github.com/user/emails") {
    return Response.json([{ email: user.email, primary: true, verified: user.verified ?? true }]);
  }
  return undefined;
}

function requestUrl(input: string | URL | Request) {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.href;
  }
  return input.url;
}

// Answers GitHub's OAuth and API calls; everything else goes to the real fetch.
export function fakeGitHub(user: GitHubUser) {
  const realFetch = globalThis.fetch;
  return vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    const response = githubResponse(requestUrl(input), user);
    if (response) {
      return Promise.resolve(response);
    }
    return realFetch(input, init);
  });
}
