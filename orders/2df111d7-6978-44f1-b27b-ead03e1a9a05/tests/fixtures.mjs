import { encodeEventTopics, encodeAbiParameters } from 'viem';
import { checkedInEvent } from '../src/abi.mjs';

export const TOPIC = encodeEventTopics({ abi: [checkedInEvent] })[0];

export function makeLog(overrides = {}) {
  const data = encodeAbiParameters(
    [{ type: 'address' }, { type: 'uint32' }, { type: 'uint32' }, { type: 'bytes32' }, { type: 'uint64' }],
    [overrides.address ?? '0x1111111111111111111111111111111111111111', overrides.streak ?? 2, overrides.bestStreak ?? 3, overrides.checkpoint ?? '0x' + 'ab'.repeat(32), overrides.timestamp ?? 100n]
  );
  return {
    address: '0x9999999999999999999999999999999999999999',
    topics: [TOPIC],
    data,
    blockNumber: overrides.blockNumber ?? 10n,
    transactionHash: overrides.txHash ?? '0x' + '11'.repeat(32),
    logIndex: overrides.logIndex ?? 0n
  };
}
