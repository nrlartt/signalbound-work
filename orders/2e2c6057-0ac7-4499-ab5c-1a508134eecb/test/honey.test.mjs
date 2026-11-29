import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMoisture, grade, frameYield } from "../src/honey.mjs";

test("parseMoisture(\"17.5\") equals 175", () => {
  assert.strictEqual(parseMoisture("17.5"), 175);
});

test("parseMoisture(\"9.0\") equals 90", () => {
  assert.strictEqual(parseMoisture("9.0"), 90);
});

test("parseMoisture(\"17.50\") throws bad reading", () => {
  assert.throws(() => parseMoisture("17.50"), { message: "bad reading" });
});

test("parseMoisture(\"17\") throws bad reading", () => {
  assert.throws(() => parseMoisture("17"), { message: "bad reading" });
});

test("parseMoisture(17.5) throws bad reading", () => {
  assert.throws(() => parseMoisture(17.5), { message: "bad reading" });
});

test("grade(175) equals A", () => {
  assert.strictEqual(grade(175), "A");
});

test("grade(176) equals B", () => {
  assert.strictEqual(grade(176), "B");
});

test("grade(185) equals B", () => {
  assert.strictEqual(grade(185), "B");
});

test("grade(200) equals C", () => {
  assert.strictEqual(grade(200), "C");
});

test("grade(201) equals reject", () => {
  assert.strictEqual(grade(201), "reject");
});

test("grade(-1) throws bad reading", () => {
  assert.throws(() => grade(-1), { message: "bad reading" });
});

test("frameYield(10) equals 19800", () => {
  assert.strictEqual(frameYield(10), 19800);
});

test("frameYield(1, 1001) equals 901", () => {
  assert.strictEqual(frameYield(1, 1001), 901);
});

test("frameYield(41) throws bad frames", () => {
  assert.throws(() => frameYield(41), { message: "bad frames" });
});

test("frameYield(1, 0) throws bad weight", () => {
  assert.throws(() => frameYield(1, 0), { message: "bad weight" });
});