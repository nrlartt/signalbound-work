export function routeCisterns(inflow, terraces) {
  if (!Array.isArray(terraces)) {
    throw new Error('terrace collection must be an array');
  }

  if (typeof inflow !== 'number' || !Number.isFinite(inflow) || inflow < 0) {
    throw new Error('inflow must be a non-negative finite number');
  }

  const validated = terraces.map((terrace, index) => {
    if (typeof terrace !== 'object' || terrace === null) {
      throw new Error(`terrace at index ${index} must be an object`);
    }

    const { id, priority, capacityLiters, currentLevelLiters, lossRate } = terrace;

    if (typeof capacityLiters !== 'number' || !Number.isFinite(capacityLiters) || capacityLiters < 0) {
      throw new Error(`terrace at index ${index} has invalid capacityLiters`);
    }
    if (typeof currentLevelLiters !== 'number' || !Number.isFinite(currentLevelLiters) || currentLevelLiters < 0) {
      throw new Error(`terrace at index ${index} has invalid currentLevelLiters`);
    }
    const freeHeadroom = capacityLiters - currentLevelLiters;
    if (freeHeadroom < 0) {
      throw new Error(`terrace at index ${index} has negative free headroom`);
    }
    if (typeof lossRate !== 'number' || !Number.isFinite(lossRate) || lossRate < 0 || lossRate >= 1) {
      throw new Error(`terrace at index ${index} has invalid lossRate`);
    }
    if (typeof priority !== 'number' || !Number.isFinite(priority)) {
      throw new Error(`terrace at index ${index} has invalid priority`);
    }

    return {
      id,
      priority,
      capacityLiters,
      currentLevelLiters,
      lossRate,
      freeHeadroom
    };
  });

  const ordered = validated
    .map((terrace, index) => ({ terrace, index }))
    .sort((a, b) => b.terrace.priority - a.terrace.priority || a.index - b.index)
    .map(({ terrace }) => terrace);

  let remaining = inflow;
  const results = [];

  for (const terrace of ordered) {
    const grossDraw = Math.min(remaining, terrace.freeHeadroom / (1 - terrace.lossRate));
    const delivered = grossDraw * (1 - terrace.lossRate);
    remaining -= grossDraw;

    results.push({
      id: terrace.id,
      delivered,
      overflow: terrace.freeHeadroom - delivered
    });
  }

  return {
    results,
    unallocated: remaining
  };
}
