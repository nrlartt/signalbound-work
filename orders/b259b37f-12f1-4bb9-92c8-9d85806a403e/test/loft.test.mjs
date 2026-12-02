import { test } from "node:test";
import { strict as assert } from "node:assert/strict";
import {
  readyOn,
  flipsDue,
  earliestFlip,
  loftLabel
} from "../src/index.mjs";

test("readyOn with rag starting 2027-05-01 returns 2027-05-15", () => {
  assert.strictEqual(readyOn("rag", "2027-05-01"), "2027-05-15");
});

test("readyOn with bast starting 2027-05-01 returns 2027-05-11", () => {
  assert.strictEqual(readyOn("bast", "2027-05-01"), "2027-05-11");
});

test("readyOn with hemp starting 2027-05-01 returns 2027-05-22", () => {
  assert.strictEqual(readyOn("hemp", "2027-05-01"), "2027-05-22");
});

test("readyOn with cotton starting 2027-05-01 returns 2027-05-08", () => {
  assert.strictEqual(readyOn("cotton", "2027-05-01"), "2027-05-08");
});

test("readyOn with rag starting 2028-02-29 returns 2028-03-14", () => {
  assert.strictEqual(readyOn("rag", "2028-02-29"), "2028-03-14");
});

test("readyOn with fibre toString starting 2027-05-01 throws unknown fibre", () => {
  assert.throws(
    () => readyOn("fibre toString", "2027-05-01"),
    { message: "unknown fibre" }
  );
});

test("readyOn with rag starting 2027-02-30 throws bad day", () => {
  assert.throws(() => readyOn("rag", "2027-02-30"), { message: "bad day" });
});

test("flipsDue with rag from 2027-05-01 to 2027-05-15 returns 7", () => {
  assert.strictEqual(flipsDue("rag", "2027-05-01", "2027-05-15"), 7);
});

test("flipsDue with rag from 2027-05-01 to 2027-05-14 returns 6", () => {
  assert.strictEqual(flipsDue("rag", "2027-05-01", "2027-05-14"), 6);
});

test("flipsDue with cotton from 2027-05-01 to 2027-04-30 throws before start", () => {
  assert.throws(
    () => flipsDue("cotton", "2027-05-01", "2027-04-30"),
    { message: "before start" }
  );
});

test("earliestFlip with rag last flipped 2027-05-03 returns 2027-05-05", () => {
  assert.strictEqual(earliestFlip("rag", "2027-05-03"), "2027-05-05");
});

test("earliestFlip with hemp last flipped 2027-05-10 returns 2027-05-12", () => {
  assert.strictEqual(earliestFlip("hemp", "2027-05-10"), "2027-05-12");
});

test("loftLabel with age 4 returns wet", () => {
  assert.strictEqual(loftLabel(4), "wet");
});

test("loftLabel with age 5 returns green", () => {
  assert.strictEqual(loftLabel(5), "green");
});

test("loftLabel with age 20 returns seasoned", () => {
  assert.strictEqual(loftLabel(20), "seasoned");
});

test("loftLabel with age 21 returns ready", () => {
  assert.strictEqual(loftLabel(21), "ready");
});

test("loftLabel with age 1.5 throws bad age", () => {
  assert.throws(() => loftLabel(1.5), { message: "bad age" });
});