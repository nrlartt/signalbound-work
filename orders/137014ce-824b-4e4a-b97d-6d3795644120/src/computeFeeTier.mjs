export function computeFeeTier(amount) {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error('invalid amount');
  }

  if (amount === 0) {
    return { tier: 'zero', bps: 0, fee: 0, net: 0 };
  }

  let tier;
  let bps;
  if (amount < 10000) {
    tier = 'standard';
    bps = 50;
  } else if (amount < 100000) {
    tier = 'pro';
    bps = 30;
  } else {
    tier = 'whale';
    bps = 15;
  }

  let fee = Math.floor((amount * bps) / 10000);
  if (fee < 1) {
    fee = 1;
  }
  if (fee > amount) {
    fee = amount;
  }

  const net = Math.max(0, amount - fee);
  return { tier, bps, fee, net };
}
