import { describe, expect, it } from "vitest";
import { timeAgo } from "./time-ago.js";

const now = new Date("2027-03-10T12:00:00Z").getTime();

describe("timeAgo", () => {
  it("rounds down to the largest unit that fits", () => {
    expect(timeAgo("2027-03-10T11:59:30Z", now)).toBe("Just now");
    expect(timeAgo("2027-03-10T11:01:00Z", now)).toBe("59 minutes ago");
    expect(timeAgo("2027-03-10T09:30:00Z", now)).toBe("2 hours ago");
    expect(timeAgo("2027-03-09T11:00:00Z", now)).toBe("yesterday");
    expect(timeAgo("2027-03-05T12:00:00Z", now)).toBe("5 days ago");
  });
});
