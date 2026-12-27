function isValidPulseRecord(pulse) {
  if (pulse === null || typeof pulse !== 'object' || Array.isArray(pulse)) {
    return false;
  }
  if (!Number.isFinite(pulse.time)) {
    return false;
  }
  if (!Object.hasOwn(pulse, 'channel') || pulse.channel === undefined) {
    return false;
  }
  if (typeof pulse.outerVeto !== 'boolean') {
    return false;
  }
  return true;
}

export function classifyCoincidenceTriggers(pulses, windowLengthNs, minDistinctChannels) {
  if (!Array.isArray(pulses)) {
    throw new TypeError('pulses must be an array');
  }
  if (!Number.isFinite(windowLengthNs) || windowLengthNs < 0) {
    throw new RangeError('windowLengthNs must be a finite non-negative number');
  }
  if (!Number.isInteger(minDistinctChannels) || minDistinctChannels < 1) {
    throw new RangeError('minDistinctChannels must be a positive integer');
  }

  for (const pulse of pulses) {
    if (!isValidPulseRecord(pulse)) {
      throw new TypeError(
        'each pulse must be a record with a finite numeric time, a defined channel property, and a boolean outerVeto'
      );
    }
  }

  const sortedPulses = [...pulses].sort((a, b) => a.time - b.time);
  const triggers = [];
  let index = 0;

  while (index < sortedPulses.length) {
    const startTime = sortedPulses[index].time;
    const cluster = [];

    while (
      index < sortedPulses.length &&
      sortedPulses[index].time <= startTime + windowLengthNs
    ) {
      cluster.push(sortedPulses[index]);
      index += 1;
    }

    const distinctChannels = new Set(cluster.map((pulse) => pulse.channel));
    if (distinctChannels.size >= minDistinctChannels) {
      triggers.push({
        startTime,
        pulseCount: cluster.length,
        vetoed: cluster.some((pulse) => pulse.outerVeto === true),
      });
    }
  }

  return triggers;
}
