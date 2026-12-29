import {
  registrationSchema,
  type Registration,
  type UpdateRegistrationInput,
} from "@devidian/shared";
import { apiFetch } from "./api.js";

export async function getRegistration(): Promise<Registration> {
  const response = await apiFetch("/api/registration");
  return registrationSchema.parse(await response.json());
}

export async function updateRegistration(input: UpdateRegistrationInput) {
  await apiFetch("/api/registration", "PUT", input);
}

export async function register(email: string) {
  await apiFetch("/api/registration", "POST", { email });
}
