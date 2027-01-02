import { decodeEventLog } from 'viem';
import { checkedInAbi } from './abi.mjs';

export function decodeCheckedInLog(log) {
  const decoded = decodeEventLog({
    abi: checkedInAbi,
    data: log.data,
    topics: log.topics,
    strict: true
  });
  if (decoded.eventName !== 'CheckedIn') throw new Error('unexpected event');
  const { args } = decoded;
  return {
    address: String(args[0]).toLowerCase(),
    streak: BigInt(args[1]),
    bestStreak: BigInt(args[2]),
    checkpoint: String(args[3]),
    timestamp: BigInt(args[4]),
    txHash: String(log.transactionHash).toLowerCase(),
    logIndex: BigInt(log.logIndex),
    blockNumber: BigInt(log.blockNumber)
  };
}

export function aggregateCheckedIn(decoded, records) {
  const current = records.get(decoded.address) ?? {
    address: decoded.address,
    latestStreak: 0n,
    bestStreak: 0n,
    count: 0n
  };
  // F1: persisted snapshot fields are restored as strings, so normalize them
  // to BigInt before any comparison or arithmetic.
  const currentBestStreak = BigInt(current.bestStreak);
  const currentCount = BigInt(current.count);
  // F2: bestStreak is the maximum of the recorded best streak and the decoded
  // best streak only; the decoded current streak must not overwrite it.
  const bestStreak = currentBestStreak > decoded.bestStreak
    ? currentBestStreak
    : decoded.bestStreak;
  records.set(decoded.address, {
    address: decoded.address,
    latestStreak: decoded.streak.toString(),
    bestStreak: bestStreak.toString(),
    count: (currentCount + 1n).toString()
  });
}
