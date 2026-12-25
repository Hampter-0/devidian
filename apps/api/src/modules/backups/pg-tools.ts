import { spawn } from "node:child_process";

// Through the environment, as arguments show up in the list of programs that run.
export function connectionOf(databaseUrl: string): Record<string, string> {
  const url = new URL(databaseUrl);
  const settings: Record<string, string> = {
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
  };
  const sslMode = url.searchParams.get("sslmode");
  if (sslMode) {
    settings.PGSSLMODE = sslMode;
  }
  return settings;
}

export interface PgTools {
  // Whether pg_dump is there.
  available: () => Promise<boolean>;
  dump: (file: string) => Promise<void>;
  restore: (file: string) => Promise<void>;
}

export function createPgTools(databaseUrl: string): PgTools {
  function run(program: string, args: string[]) {
    return new Promise<void>((resolve, reject) => {
      const child = spawn(program, args, {
        env: { ...process.env, ...connectionOf(databaseUrl) },
        stdio: ["ignore", "ignore", "pipe"],
      });
      let problem = "";
      child.stderr.on("data", (chunk: Buffer) => {
        problem = `${problem}${chunk.toString()}`.slice(-2000);
      });
      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0) {
          resolve();
          return;
        }
        reject(new Error(`${program} stopped with code ${String(code)}: ${problem.trim()}`));
      });
    });
  }

  return {
    available: () =>
      run("pg_dump", ["--version"]).then(
        () => true,
        () => false,
      ),
    dump: (file) => run("pg_dump", ["--format=custom", "--no-owner", "--no-acl", "--file", file]),
    restore: (file) =>
      run("pg_restore", [
        "--no-owner",
        "--no-acl",
        "--exit-on-error",
        "--single-transaction",
        "--dbname",
        connectionOf(databaseUrl).PGDATABASE ?? "",
        file,
      ]),
  };
}
