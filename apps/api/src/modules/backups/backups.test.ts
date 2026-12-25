import { mkdtempSync, rmSync } from "node:fs";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Backups } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";
import { createBackupStore } from "./backup-store.js";
import { createBackupsService } from "./backups.service.js";
import { connectionOf } from "./pg-tools.js";

let root: string;
let database: string;
let available: boolean;
const problems: unknown[] = [];
const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 5);

const tools = {
  available: () => Promise.resolve(available),
  dump: (file: string) => writeFile(file, database),
  restore: async (file: string) => {
    database = await readFile(file, "utf8");
  },
};

const data = (...path: string[]) => join(root, "data", ...path);
const store = () => createBackupStore({ dataDir: data(), backupDir: join(root, "backups"), tools });

function service(kept = 3, from = store()) {
  const onError = (error: unknown) => problems.push(error);
  return createBackupsService({ store: from, tools, kept, time: "03:00", onError });
}

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "devidian-backups-"));
  database = "first";
  available = true;
  problems.length = 0;
  await mkdir(data("files"), { recursive: true });
  await writeFile(data("files", "hay"), "hay");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("backups", () => {
  it("are made once a day, after the time for it", async () => {
    const backups = service();
    await backups.run(at(24, 12));
    await backups.run(at(24, 13));
    await backups.run(at(25, 2));
    expect((await store().list()).map(({ madeAt }) => madeAt)).toEqual([at(24, 12)]);
    await backups.run(at(25, 3));
    await backups.run(at(25, 4));
    expect(await store().list()).toHaveLength(2);
    expect(await backups.status()).toMatchObject({
      state: "on",
      running: false,
      last: { madeAt: at(25, 3).toISOString() },
      failedAt: null,
      count: 2,
    });
  });

  it("keep the newest ones and share files that stay the same", async () => {
    const backups = service(2);
    for (const day of [21, 22, 23]) {
      await backups.run(at(day, 4));
    }
    const all = await store().list();
    expect(all.map(({ madeAt }) => madeAt)).toEqual([at(23, 4), at(22, 4)]);
    const [one, two] = await Promise.all(
      all.map(({ name }) => stat(join(root, "backups", name, "files", "hay"))),
    );
    expect(one?.ino).toBe(two?.ino);
    expect((await stat(data("files", "hay"))).ino).not.toBe(one?.ino);
  });

  it("put back the database and files that are gone or cut short", async () => {
    await writeFile(data("files", "water"), "water");
    const { name } = await store().make(at(24, 3));
    database = "second";
    await rm(data("files", "hay"));
    await writeFile(data("files", "water"), "wat");
    await store().restore(name);
    expect(database).toBe("first");
    expect(await readFile(data("files", "hay"), "utf8")).toBe("hay");
    expect(await readFile(data("files", "water"), "utf8")).toBe("water");
  });

  it("say when one failed, try again later and leave nothing half done", async () => {
    const dump = vi.spyOn(tools, "dump").mockRejectedValue(new Error("disk full"));
    const backups = service();
    await backups.run(at(24, 4));
    await backups.run(new Date(at(24, 4).getTime() + 60_000));
    expect(dump).toHaveBeenCalledTimes(1);
    expect(problems).toHaveLength(1);
    expect(await backups.status()).toMatchObject({
      last: null,
      failedAt: at(24, 4).toISOString(),
    });
    dump.mockRestore();
    await backups.run(at(24, 6));
    expect(await backups.status()).toMatchObject({ failedAt: null, count: 1 });
    const left = await readdir(join(root, "backups"));
    expect(left.filter((name) => name.includes("unfinished"))).toEqual([]);
  });

  it("aren't made when they are off or the program is missing", async () => {
    await service(0).run(at(24, 4));
    expect(await service(0).status()).toMatchObject({ state: "off" });
    available = false;
    await service().run(at(24, 4));
    expect(await service().status()).toMatchObject({ state: "no-program", last: null });
    expect(await service().start()).toBe(false);
  });

  it("read the connection from the address of the database", () => {
    const url = "postgres://hampter:p%40ss@db.example.com/cage?sslmode=require";
    expect(connectionOf(url)).toEqual({
      PGHOST: "db.example.com",
      PGPORT: "5432",
      PGUSER: "hampter",
      PGPASSWORD: "p@ss",
      PGDATABASE: "cage",
      PGSSLMODE: "require",
    });
  });
});

describe("the backups of a workspace", () => {
  it("are only for admins, who can start one", async () => {
    const server = await createTestServer({ backups: service() });
    const jane = await addUser(server, "Jane Doe", "admin");
    const john = await addUser(server, "John Doe", "member");
    const call = (method: "GET" | "POST", { cookie }: { cookie: string }) =>
      server.app.inject({ method, url: "/api/backups", headers: { cookie } });
    expect((await call("GET", john)).statusCode).toBe(403);
    expect((await call("POST", john)).statusCode).toBe(403);
    expect((await call("POST", jane)).statusCode).toBe(202);
    await vi.waitFor(async () => {
      expect((await call("GET", jane)).json<Backups>()).toMatchObject({ running: false, count: 1 });
    });
    await server.app.close();
  });
});
