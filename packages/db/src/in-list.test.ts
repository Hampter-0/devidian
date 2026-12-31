import { PgDialect } from "drizzle-orm/pg-core";
import { expect, it } from "vitest";
import { contains, inArray, task } from "./index.js";

const query = (part: Parameters<PgDialect["sqlToQuery"]>[0]) => new PgDialect().sqlToQuery(part);

it("sends a long list of ids as one value", () => {
  const ids = Array.from({ length: 70_000 }, () => crypto.randomUUID());
  const { sql, params } = query(inArray(task.id, ids));
  expect(sql).toBe('"task"."id" = any($1::uuid[])');
  expect(params).toEqual([`{${ids.join(",")}}`]);
  expect(query(inArray(task.id, ids.slice(0, 2))).params).toHaveLength(2);
});

it("takes what someone looks for literally", () => {
  expect(query(contains(task.title, "100% (.*)")).params).toEqual(["***=100% (.*)"]);
});
