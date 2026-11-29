export function parseMoisture(reading) {
  if (typeof reading !== "string") {
    throw new Error("bad reading");
  }
  const match = reading.match(/^\d{1,2}\.\d$/);
  if (!match) {
    throw new Error("bad reading");
  }
  return Number(reading.replace(".", ""));
}

export function grade(moisture) {
  if (typeof moisture !== "number" || !Number.isInteger(moisture) || moisture < 0) {
    throw new Error("bad reading");
  }
  if (moisture <= 175) {
    return "A";
  }
  if (moisture <= 185) {
    return "B";
  }
  if (moisture <= 200) {
    return "C";
  }
  return "reject";
}

export function frameYield(frames, gramsPerFrame = 2200) {
  if (typeof frames !== "number" || !Number.isInteger(frames) || frames < 0 || frames > 40) {
    throw new Error("bad frames");
  }
  if (typeof gramsPerFrame !== "number" || !Number.isInteger(gramsPerFrame) || gramsPerFrame <= 0) {
    throw new Error("bad weight");
  }
  return Math.round(frames * gramsPerFrame * 0.9);
}