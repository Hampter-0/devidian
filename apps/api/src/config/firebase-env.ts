import { createPrivateKey } from "node:crypto";
import type { FirebaseApp } from "@devidian/shared";
import { z } from "zod";

export const ANDROID_PACKAGE = "nl.devidian.app";

// The contents of a JSON file, as they are or in base64 for places that can't hold quotes.
const jsonFile = z.string().transform((text, context): unknown => {
  let json = text.trim();
  if (!json.startsWith("{")) {
    json = Buffer.from(json, "base64").toString("utf8");
  }
  try {
    return JSON.parse(json);
  } catch {
    // Without the text, as that can hold a private key.
    context.addIssue("must be the contents of the JSON file, or those in base64");
    return z.NEVER;
  }
});

function isPrivateKey(pem: string) {
  try {
    return createPrivateKey(pem).asymmetricKeyType === "rsa";
  } catch {
    return false;
  }
}

export const serviceAccountSchema = jsonFile.pipe(
  z
    .object({
      project_id: z.string().regex(/^[\w-]+$/),
      client_email: z.email(),
      private_key: z.string().refine(isPrivateKey, "is not a private key"),
    })
    .transform(({ project_id, client_email, private_key }) => ({
      projectId: project_id,
      email: client_email,
      privateKey: private_key,
    })),
);

export const firebaseConfigSchema = jsonFile.pipe(
  z
    .object({
      project_info: z.object({ project_number: z.string(), project_id: z.string() }),
      client: z.array(
        z.object({
          client_info: z.object({
            mobilesdk_app_id: z.string(),
            android_client_info: z.object({ package_name: z.string() }).optional(),
          }),
          api_key: z.array(z.object({ current_key: z.string() })),
        }),
      ),
    })
    .transform(({ project_info, client }, context): FirebaseApp => {
      const app = client.find(
        ({ client_info }) => client_info.android_client_info?.package_name === ANDROID_PACKAGE,
      );
      const apiKey = app?.api_key[0]?.current_key;
      if (!app || !apiKey) {
        context.addIssue(`has no Android app with the package name ${ANDROID_PACKAGE}`);
        // eslint-disable-next-line @typescript-eslint/no-unsafe-never -- how Zod ends a failed transform
        return z.NEVER;
      }
      return {
        projectId: project_info.project_id,
        senderId: project_info.project_number,
        appId: app.client_info.mobilesdk_app_id,
        apiKey,
      };
    }),
);

export type ServiceAccount = z.infer<typeof serviceAccountSchema>;
