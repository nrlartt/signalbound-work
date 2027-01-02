import { encodeEventTopics, encodeAbiParameters } from 'viem';
import { BADGE_ISSUED, BADGE_REVOKED } from '../src/indexer.mjs';

// Fixed literal fixtures (no network, no randomness, no wall-clock).
export const ADDR = '0x1111111111111111111111111111111111111111';
export const ADDR2 = '0x3333333333333333333333333333333333333333';
export const CONTRACT = '0x2222222222222222222222222222222222222222';
export const BADGE = '0x' + 'ab'.repeat(32);
export const TX1 = '0x' + '11'.repeat(32);
export const TX2 = '0x' + '22'.repeat(32);
export const TX3 = '0x' + '33'.repeat(32);

export function makeLog(eventName, recipient, badgeId, extra, txHash, logIndex) {
  const ev = eventName === 'BadgeIssued' ? BADGE_ISSUED : BADGE_REVOKED;
  const topics = encodeEventTopics({ abi: [ev], args: { recipient, badgeId } });
  let data;
  if (eventName === 'BadgeIssued') {
    data = encodeAbiParameters(
      [{ type: 'string' }, { type: 'uint64' }],
      [extra.metadata, extra.issuedAt]
    );
  } else {
    data = encodeAbiParameters([{ type: 'uint64' }], [extra.revokedAt]);
  }
  return {
    address: CONTRACT,
    blockNumber: 10n,
    transactionHash: txHash,
    logIndex,
    data,
    topics
  };
}
