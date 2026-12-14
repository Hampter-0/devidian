import { index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { invitation } from "./invitation.js";

export const team = pgTable("team", {
  id: id(),
  name: text().notNull().unique(),
  ...timestamps(),
});

export const teamMember = pgTable(
  "team_member",
  {
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.teamId, table.userId] }), index().on(table.userId)],
);

// Teams someone joins when they accept the invite.
export const invitationTeam = pgTable(
  "invitation_team",
  {
    invitationId: uuid()
      .notNull()
      .references(() => invitation.id, { onDelete: "cascade" }),
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.invitationId, table.teamId] })],
);
