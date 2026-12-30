import { expect, test } from "vitest";
import { createGlide } from "./glide.js";

const first = {};
const second = {};
const same = {};
const from = { x: 0, y: 0 };
const to = { x: 100, y: 50 };

test("gets there in small steps, without going past it", () => {
  const glide = createGlide();
  glide(first, from, 0);
  const steps = [16, 32, 48, 400].map((time) => glide(second, to, time).x);
  expect(steps[0]).toBeGreaterThan(5);
  expect(steps[0]).toBeLessThan(40);
  expect(steps).toEqual([...steps].sort((one, other) => one - other));
  expect(steps[3]).toBeCloseTo(100, 0);
});

test("goes along at once when the page moves under it", () => {
  const glide = createGlide();
  glide(same, from, 0);
  expect(glide(same, to, 16)).toEqual(to);
});

test("starts where it is when it was away", () => {
  const glide = createGlide();
  glide(first, from, 0);
  expect(glide(second, to, 1000)).toEqual(to);
});
