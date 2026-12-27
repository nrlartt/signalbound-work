import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from 'viem';

export const FIXTURE_CHAIN_ID = 11155111;
export const FIXTURE_CONTRACT = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const FIXTURE_START_BLOCK = 12422200n;
export const FIXTURE_TO_BLOCK = 12422210n;

export const TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)',
);

// Fixed literal addresses/values (no randomness, no wall clock).
export const ALICE = '0x00000000000000000000000000000000000000a1';
export const BOB = '0x00000000000000000000000000000000000000b2';
export const CAROL = '0x00000000000000000000000000000000000000c3';

export const TX1 = '0x' + '11'.repeat(32);
export const TX2 = '0x' + '22'.repeat(32);
export const TX3 = '0x' + '33'.repeat(32);
export const TX4 = '0x' + '44'.repeat(32);

export function makeTransferLog({ blockNumber, logIndex, transactionHash, from, to, value }) {
  const topics = encodeEventTopics({
    abi: [TRANSFER_EVENT],
    args: { from, to },
  });
  const data = encodeAbiParameters([{ type: 'uint256' }], [value]);
  return {
    address: FIXTURE_CONTRACT,
    blockNumber,
    transactionHash,
    logIndex,
    topics,
    data,
    removed: false,
  };
}

export const FIXTURE_LOGS = [
  makeTransferLog({
    blockNumber: 12422200n,
    logIndex: 0,
    transactionHash: TX1,
    from: ALICE,
    to: BOB,
    value: 1000000n,
  }),
  makeTransferLog({
    blockNumber: 12422201n,
    logIndex: 0,
    transactionHash: TX2,
    from: BOB,
    to: CAROL,
    value: 250000n,
  }),
  makeTransferLog({
    blockNumber: 12422205n,
    logIndex: 1,
    transactionHash: TX3,
    from: ALICE,
    to: CAROL,
    value: 500000n,
  }),
];

export function makeFixture(overrides = {}) {
  return {
    chainId: FIXTURE_CHAIN_ID,
    address: FIXTURE_CONTRACT,
    startBlock: FIXTURE_START_BLOCK.toString(),
    toBlock: FIXTURE_TO_BLOCK.toString(),
    logs: FIXTURE_LOGS,
    ...overrides,
  };
}
