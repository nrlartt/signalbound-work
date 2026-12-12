import test from "node:test";
import assert from "node:assert/strict";
import { feedGrams, tankLitres, ticket, feedingAt, tankCode } from "../src/index.mjs";

const msg = (m) => (e) => e instanceof Error && e.message === m;

test("feedGrams values", () => {
  assert.equal(feedGrams(1, 1), 0.1);
  assert.equal(feedGrams(10, 4), 1.2);
  assert.equal(feedGrams(500, 60), 900);
});

test("feedGrams rejects bad count and size", () => {
  assert.throws(() => feedGrams(2.5, 5), msg("count?"));
  assert.throws(() => feedGrams(0, 5), msg("count?"));
  assert.throws(() => feedGrams(501, 5), msg("count?"));
  assert.throws(() => feedGrams(5, 61), msg("size?"));
  assert.throws(() => feedGrams(5, 0), msg("size?"));
});

test("tankLitres values", () => {
  assert.equal(tankLitres(100, 50, 40), 180);
  assert.equal(tankLitres(10, 10, 10), 0);
  assert.equal(tankLitres(33, 21, 17), 10);
});

test("tankLitres rejects bad dimensions", () => {
  assert.throws(() => tankLitres(100, 50, "40"), msg("cm?"));
  assert.throws(() => tankLitres(9, 50, 40), msg("cm?"));
  assert.throws(() => tankLitres(100, 401, 40), msg("cm?"));
  assert.throws(() => tankLitres(100, 50.5, 40), msg("cm?"));
});

test("ticket prices", () => {
  assert.equal(ticket(3, false), 0);
  assert.equal(ticket(4, false), 650);
  assert.equal(ticket(16, false), 1100);
  assert.equal(ticket(64, true), 550);
  assert.equal(ticket(65, false), 700);
  assert.equal(ticket(15, true), 325);
});

test("ticket rejects bad input", () => {
  assert.throws(() => ticket(30, 1), msg("member?"));
  assert.throws(() => ticket(-1, false), msg("age?"));
  assert.throws(() => ticket(121, false), msg("age?"));
  assert.throws(() => ticket(1.5, false), msg("age?"));
});

test("feedingAt windows", () => {
  assert.equal(feedingAt(600), "Sharks");
  assert.equal(feedingAt(619), "Sharks");
  assert.equal(feedingAt(620), "none");
  assert.equal(feedingAt(900), "Otters");
  assert.equal(feedingAt(720), "Rays");
  assert.equal(feedingAt(540), "none");
});

test("feedingAt rejects out of range", () => {
  assert.throws(() => feedingAt(539), msg("minute?"));
  assert.throws(() => feedingAt(1081), msg("minute?"));
  assert.throws(() => feedingAt(600.5), msg("minute?"));
});

test("tankCode formatting", () => {
  assert.equal(tankCode("reef", 3), "RF-03");
  assert.equal(tankCode("deep", 99), "DP-99");
  assert.equal(tankCode("kelp", 3), "KP-03");
  assert.equal(tankCode("river", 3), "RV-03");
});

test("tankCode rejects bad input", () => {
  assert.throws(() => tankCode("constructor", 3), msg("zone?"));
  assert.throws(() => tankCode(5, 3), msg("zone?"));
  assert.throws(() => tankCode("river", 100), msg("n?"));
  assert.throws(() => tankCode("river", 0), msg("n?"));
  assert.throws(() => tankCode("river", 1.5), msg("n?"));
});
