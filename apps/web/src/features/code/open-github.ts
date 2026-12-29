import type { GithubManifest } from "@devidian/shared";

// GitHub only takes the description of an app from a form in the browser of whoever makes it.
export function openGithub({ action, manifest }: GithubManifest) {
  const form = document.createElement("form");
  form.method = "post";
  form.action = action;
  const field = document.createElement("input");
  field.type = "hidden";
  field.name = "manifest";
  field.value = manifest;
  form.append(field);
  document.body.append(form);
  form.submit();
}
