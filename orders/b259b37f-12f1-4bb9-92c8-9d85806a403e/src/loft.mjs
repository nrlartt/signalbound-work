import { fibres } from "./fibres.mjs";
import {
  parseIsoDate,
  formatIsoDate,
  addDays
} from "./dates.mjs";

function requireFibre(name) {
  if (!(name in fibres)) {
    throw new Error("unknown fibre");
  }
  return fibres[name];
}

export function readyOn(fibreName, start) {
  const fibre = requireFibre(fibreName);
  const startMs = parseIsoDate(start);
  return formatIsoDate(addDays(startMs, fibre.dry));
}

export function flipsDue(fibreName, start, today) {
  const fibre = requireFibre(fibreName);
  const startMs = parseIsoDate(start);
  const todayMs = parseIsoDate(today);
  if (todayMs < startMs) {
    throw new Error("before start");
  }
  const diffDays = (todayMs - startMs) / (24 * 60 * 60 * 1000);
  return Math.floor(diffDays / fibre.flip);
}

export function earliestFlip(fibreName, lastFlip) {
  const fibre = requireFibre(fibreName);
  const lastMs = parseIsoDate(lastFlip);
  return formatIsoDate(addDays(lastMs, fibre.flip));
}

export function loftLabel(age) {
  if (typeof age !== "number" || !Number.isInteger(age) || age < 0) {
    throw new Error("bad age");
  }
  if (age < 5) {
    return "wet";
  }
  if (age <= 11) {
    return "green";
  }
  if (age <= 20) {
    return "seasoned";
  }
  return "ready";
}