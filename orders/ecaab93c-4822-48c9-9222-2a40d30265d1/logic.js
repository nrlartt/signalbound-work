function calculatePumpingHours(volume, mills) {
  if (!Number.isFinite(volume) || !Number.isFinite(mills)) return null;
  if (volume < 1000 || volume > 500000) return null;
  if (!Number.isInteger(mills) || mills < 1 || mills > 19) return null;
  return volume / (mills * 60 * 60);
}
function waterPumpingState(polder, lowBasin, highBasin) {
  return {
    lowMills: polder > lowBasin,
    highMills: lowBasin > highBasin
  };
}
if (typeof module !== 'undefined') module.exports = { calculatePumpingHours, waterPumpingState };