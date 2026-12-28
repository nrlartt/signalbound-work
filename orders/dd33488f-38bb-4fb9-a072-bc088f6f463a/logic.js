function calculateClearance(draught, tide) {
  return 8.6 + (7 - tide) - draught;
}
function needsLift(clearance) {
  return clearance <= 0;
}
function validatePlannerInput(draught, tide) {
  if (!Number.isFinite(draught) || draught < 3 || draught > 42) return false;
  if (!Number.isFinite(tide) || tide < 0 || tide > 7) return false;
  return true;
}
if (typeof module !== 'undefined') {
  module.exports = { calculateClearance, needsLift, validatePlannerInput };
}