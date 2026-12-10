import { randomInt, timingSafeEqual } from "node:crypto";

// No 0/O or 1/I/L, so the code is easy to copy from a terminal.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const GROUPS = 3;
const GROUP_LENGTH = 4;

function randomGroup() {
  let group = "";
  for (let i = 0; i < GROUP_LENGTH; i++) {
    group += ALPHABET.charAt(randomInt(ALPHABET.length));
  }
  return group;
}

export function generateSetupCode() {
  return Array.from({ length: GROUPS }, randomGroup).join("-");
}

function normalize(code: string) {
  return code.trim().toUpperCase();
}

export function setupCodesMatch(expected: string, given: string) {
  const a = Buffer.from(normalize(expected));
  const b = Buffer.from(normalize(given));
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}
