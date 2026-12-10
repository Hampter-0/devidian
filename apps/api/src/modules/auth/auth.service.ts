import type { Auth } from "./auth.js";

export interface NewUser {
  name: string;
  email: string;
  password: string;
}

// Open sign-up is disabled, so accounts are created here: by the setup wizard now, invites later.
export async function createUserWithPassword(auth: Auth, input: NewUser) {
  const context = await auth.$context;
  const user = await context.internalAdapter.createUser(
    { name: input.name, email: input.email.toLowerCase(), emailVerified: true },
    { method: "admin" },
  );
  await context.internalAdapter.linkAccount({
    userId: user.id,
    providerId: "credential",
    accountId: user.id,
    password: await context.password.hash(input.password),
  });
  return user;
}
