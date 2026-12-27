// Fixed literal offline fixtures for deterministic tests. No network, no randomness, no wall clock.
export const CONTRACT = '0xfff9976782d46cc05630d1f6ebab18b2324d6b14';
export const CHAIN_ID = 11155111n;
export const START_BLOCK = 12423900n;
export const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

export const ADDR_SRC = '0x1111111111111111111111111111111111111111';
export const ADDR_DST = '0x2222222222222222222222222222222222222222';
export const ADDR_DST2 = '0x3333333333333333333333333333333333333333';

function makeAddressWord(address) {
  const clean = address.toLowerCase().replace(/^0x/, '');
  return `0x${'0'.repeat(24)}${clean}`;
}

function makeUint256Word(value) {
  return `0x${value.toString(16).padStart(64, '0')}`;
}

export function makeTransferLog({ blockNumber, txHashByte, logIndex, src, dst, wad }) {
  return {
    address: CONTRACT,
    blockNumber: `0x${blockNumber.toString(16)}`,
    transactionHash: `0x${txHashByte.repeat(64)}`,
    logIndex: `0x${logIndex.toString(16)}`,
    topics: [TRANSFER_TOPIC, makeAddressWord(src), makeAddressWord(dst)],
    data: makeUint256Word(wad)
  };
}

export const LOG_A = makeTransferLog({
  blockNumber: 12423900n,
  txHashByte: 'a',
  logIndex: 0,
  src: ADDR_SRC,
  dst: ADDR_DST,
  wad: 5n
});

export const LOG_B = makeTransferLog({
  blockNumber: 12423901n,
  txHashByte: 'b',
  logIndex: 1,
  src: ADDR_DST,
  dst: ADDR_DST2,
  wad: 2n
});

export const LOG_B_RANGE_2 = makeTransferLog({
  blockNumber: 12423905n,
  txHashByte: 'b',
  logIndex: 1,
  src: ADDR_DST,
  dst: ADDR_DST2,
  wad: 2n
});
