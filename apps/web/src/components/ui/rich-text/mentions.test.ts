import { describe, expect, it } from "vitest";
import { fakeMember } from "../../../testing/fake-members.js";
import { mentionedIds, splitMentions } from "@devidian/shared";
import { matchingPeople, mentionQuery } from "./mentions.js";

const jane = fakeMember("Jane", "member");
const janeDoe = fakeMember("Jane Doe", "member");
const john = fakeMember("John Doe", "member");
const people = [jane, janeDoe, john];

describe("mentions", () => {
  it("knows what is typed after the @ at the cursor", () => {
    expect(mentionQuery("Ask @jo", 7)).toBe("jo");
    expect(mentionQuery("Ask @jane do", 12)).toBe("jane do");
    expect(mentionQuery("Ask @", 5)).toBe("");
    expect(mentionQuery("Ask @John Doe ", 14)).toBeUndefined();
    expect(mentionQuery("jane@example", 12)).toBeUndefined();
  });

  it("finds people by the start of any part of their name", () => {
    expect(matchingPeople(people, "do")).toEqual([janeDoe, john]);
    expect(matchingPeople(people, "ohn")).toEqual([]);
  });

  it("reads the longest name that fits", () => {
    expect(mentionedIds("Hi @Jane Doe!", people)).toEqual([janeDoe.id]);
    expect(mentionedIds("Hi @Jane, and @Janet", people)).toEqual([jane.id]);
    expect(splitMentions("Hi @John Doe!", people)).toEqual(["Hi ", "@John Doe", "!"]);
    expect(splitMentions("Hi", [])).toEqual(["Hi"]);
  });
});
