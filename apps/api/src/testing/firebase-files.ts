import { generateKeyPairSync } from "node:crypto";

const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

export const firebaseKey = publicKey;

export const serviceAccountFile = {
  type: "service_account",
  project_id: "hampter-app",
  client_email: "push@hampter-app.iam.gserviceaccount.com",
  private_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
};

export const androidConfigFile = {
  project_info: { project_number: "123456", project_id: "hampter-app" },
  client: [
    {
      client_info: {
        mobilesdk_app_id: "1:123456:android:abc",
        android_client_info: { package_name: "nl.devidian.app" },
      },
      api_key: [{ current_key: "public-key" }],
    },
  ],
};
