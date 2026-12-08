import { parseEnv } from "./config/env.js";
import { buildServer } from "./server.js";

const env = parseEnv(process.env);
const app = buildServer(env);

async function shutdown(signal: NodeJS.Signals) {
  app.log.info({ signal }, "shutting down");
  await app.close();
  process.exit(0);
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void shutdown(signal);
  });
}

await app.listen({ host: env.HOST, port: env.PORT });
