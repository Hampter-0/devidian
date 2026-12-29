import type { PullReview } from "@devidian/shared";
import type { BadgeTone } from "../Badge.js";

export const REVIEWS: Record<PullReview, { label: string; tone: BadgeTone }> = {
  approved: { label: "Approved", tone: "success" },
  changes_requested: { label: "Changes requested", tone: "danger" },
  needed: { label: "Needs review", tone: "warning" },
};
