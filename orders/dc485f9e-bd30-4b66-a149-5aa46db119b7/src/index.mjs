// Behaviour implemented from spec.md only.

const FEEDINGS = [
  { start: 600, name: "Sharks" },
  { start: 720, name: "Rays" },
  { start: 900, name: "Otters" },
];
const FEEDING_WINDOW_MINUTES = 20;

const ZONE_CODES = new Map([
  ["reef", "RF"],
  ["kelp", "KP"],
  ["river", "RV"],
  ["deep", "DP"],
]);

function isIntInRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

export function feedGrams(count, sizeCm) {
  if (!isIntInRange(count, 1, 500)) throw new Error("count?");
  if (!isIntInRange(sizeCm, 1, 60)) throw new Error("size?");
  const tenths = count * sizeCm * 3; // value to be divided by 10, rounded up
  const roundedUp = Math.floor((tenths + 9) / 10); // integer ceil(tenths / 10)
  return roundedUp / 10;
}

export function tankLitres(length, width, height) {
  for (const d of [length, width, height]) {
    if (!isIntInRange(d, 10, 400)) throw new Error("cm?");
  }
  return Math.floor((length * width * height * 9) / 10000);
}

export function ticket(age, member) {
  if (!isIntInRange(age, 0, 120)) throw new Error("age?");
  if (typeof member !== "boolean") throw new Error("member?");
  let base;
  if (age < 4) base = 0;
  else if (age < 16) base = 650;
  else if (age >= 65) base = 700;
  else base = 1100;
  return member ? Math.floor(base / 2) : base;
}

export function feedingAt(minute) {
  if (!isIntInRange(minute, 540, 1080)) throw new Error("minute?");
  for (const f of FEEDINGS) {
    if (minute >= f.start && minute < f.start + FEEDING_WINDOW_MINUTES) return f.name;
  }
  return "none";
}

export function tankCode(zone, number) {
  if (typeof zone !== "string" || !ZONE_CODES.has(zone)) throw new Error("zone?");
  if (!isIntInRange(number, 1, 99)) throw new Error("n?");
  return `${ZONE_CODES.get(zone)}-${String(number).padStart(2, "0")}`;
}
