export function tallyVisitors(entries) {
  if (!Array.isArray(entries)) {
    throw new Error('entries must be an array');
  }
  const totals = {};
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') {
      throw new Error('invalid entry');
    }
    const { gate, visitors } = entry;
    if (typeof gate !== 'string' || gate === '') {
      throw new Error('invalid gate');
    }
    if (!Number.isInteger(visitors) || visitors < 0) {
      throw new Error('invalid visitors');
    }
    totals[gate] = (totals[gate] || 0) + visitors;
  }
  const gates = Object.keys(totals).sort();
  let busiest = null;
  if (gates.length > 0) {
    let max = -Infinity;
    for (const g of gates) {
      if (totals[g] > max) {
        max = totals[g];
        busiest = g;
      }
    }
  }
  return { totals, gates, busiest };
}
