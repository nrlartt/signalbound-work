function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function validatePond(pond, index) {
  if (pond === null || typeof pond !== 'object' || Array.isArray(pond)) {
    throw new TypeError(`Pond at index ${index} must be a plain object`);
  }
  if (typeof pond.name !== 'string') {
    throw new TypeError(`Pond at index ${index} must have a string name`);
  }
  if (!isFiniteNumber(pond.stage) || pond.stage < 0) {
    throw new TypeError(`Pond at index ${index} has an invalid stage`);
  }
  if (!isFiniteNumber(pond.capacityLiters) || pond.capacityLiters < 0) {
    throw new TypeError(`Pond at index ${index} has an invalid capacityLiters`);
  }
  if (!isFiniteNumber(pond.currentLiters) || pond.currentLiters < 0) {
    throw new TypeError(`Pond at index ${index} has an invalid currentLiters`);
  }
  if (!isFiniteNumber(pond.evapFraction) || pond.evapFraction < 0 || pond.evapFraction >= 1) {
    throw new TypeError(`Pond at index ${index} has an invalid evapFraction`);
  }
  if (typeof pond.draining !== 'boolean') {
    throw new TypeError(`Pond at index ${index} has an invalid draining flag`);
  }
}

export function planPondTransfers(brineLiters, ponds) {
  if (!isFiniteNumber(brineLiters) || brineLiters < 0) {
    throw new TypeError('brineLiters must be a non-negative finite number');
  }
  if (!Array.isArray(ponds)) {
    throw new TypeError('ponds must be an array');
  }

  const orderedPonds = ponds.map((pond, index) => {
    validatePond(pond, index);
    return { pond, index };
  }).sort((a, b) => {
    if (a.pond.stage !== b.pond.stage) {
      return a.pond.stage - b.pond.stage;
    }
    return a.index - b.index;
  });

  const steps = [];
  let remainingBrine = brineLiters;

  for (const { pond } of orderedPonds) {
    if (pond.draining === true) {
      continue;
    }
    if (remainingBrine <= 0) {
      break;
    }

    const freeVolume = Math.max(0, pond.capacityLiters - pond.currentLiters);
    const movedLiters = Math.min(remainingBrine, freeVolume);
    const afterEvapLiters = movedLiters * (1 - pond.evapFraction);

    steps.push({
      pondName: pond.name,
      movedLiters,
      afterEvapLiters
    });

    remainingBrine -= movedLiters;
  }

  return {
    steps,
    leftoverLiters: remainingBrine
  };
}

export const pondPlanner = planPondTransfers;
export const planTransfers = planPondTransfers;
export const transferBrine = planPondTransfers;
export default planPondTransfers;
