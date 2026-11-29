import { parseMoisture, grade, frameYield } from "./honey.mjs";

const reading = process.argv[2];
const frames = Number(process.argv[3]);

if (!reading) {
  console.error("Usage: node src/cli.mjs <moisture> [frames]");
  process.exit(1);
}

try {
  const moisture = parseMoisture(reading);
  const g = grade(moisture);
  const yieldGrams = frameYield(frames || 1);
  console.log(`Moisture: ${moisture} tenths of a percent`);
  console.log(`Grade: ${g}`);
  console.log(`Yield: ${yieldGrams} grams`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}