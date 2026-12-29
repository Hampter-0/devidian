import { PrivateAddressError } from "../../network/public-address.js";
import { RepoHostError } from "./repo-host.js";

// Something else than not finding it, said in a way the person can do something with.
export class RepositoryProblem extends Error {
  constructor(
    message: string,
    readonly code = 409,
  ) {
    super(message);
  }
}

// What talks to the host can fail for reasons the person can do something about.
export async function explained<T>(work: () => Promise<T>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof RepoHostError || error instanceof PrivateAddressError) {
      throw new RepositoryProblem(error.message);
    }
    throw error;
  }
}
