import { inboxSortSchema } from "@devidian/shared";
import { z } from "zod";

const on = z.literal(true).optional().catch(undefined);

export const inboxFilterSchema = z.object({
  sort: inboxSortSchema.optional().catch(undefined),
  unread: on,
  mentions: on,
  assignedToMe: on,
  assignedByMe: on,
  from: z.uuid().optional().catch(undefined),
});

// The filters, the notification you picked and the task that is open beside the list.
export const inboxSearchSchema = inboxFilterSchema.extend({
  item: z.string().optional().catch(undefined),
  task: z.string().optional().catch(undefined),
});

export type InboxFilters = z.infer<typeof inboxFilterSchema>;

export const NO_FILTERS = {
  unread: undefined,
  mentions: undefined,
  assignedToMe: undefined,
  assignedByMe: undefined,
  from: undefined,
} satisfies InboxFilters;

export function filterCount({ sort: _sort, ...filters }: InboxFilters) {
  return Object.values(filters).filter(Boolean).length;
}
