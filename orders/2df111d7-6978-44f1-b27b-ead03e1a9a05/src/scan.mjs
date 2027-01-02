import { encodeEventTopics } from 'viem';
import { checkedInAbi, checkedInEvent } from './abi.mjs';
import { decodeCheckedInLog, aggregateCheckedIn } from './decode.mjs';

const EXPECTED_CHAIN_ID = 11155111;
const BATCH_SIZE = 1000n;

export async function scanCheckedInEvents(client, options) {
  const {
    address,
    fromBlock,
    toBlock,
    state = { nextBlock: null, records: new Map(), processed: new Set() },
    retryDelayMs = 0,
    onProgress = null
  } = options;

  const chainId = await client.getChainId();
  if (chainId !== EXPECTED_CHAIN_ID) throw new Error(`unexpected chain id: ${chainId}`);

  let cursor = state.nextBlock == null ? BigInt(fromBlock) : state.nextBlock;
  const end = BigInt(toBlock);
  const records = new Map(state.records);
  const processed = new Set(state.processed);

  while (cursor <= end) {
    const batchEnd = cursor + BATCH_SIZE - 1n < end ? cursor + BATCH_SIZE - 1n : end;
    let logs;
    try {
      logs = await client.getLogs({
        address,
        event: checkedInEvent,
        fromBlock: cursor,
        toBlock: batchEnd
      });
    } catch (error) {
      if (retryDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      throw error;
    }

    const ordered = [...logs].sort((a, b) => {
      if (a.blockNumber !== b.blockNumber) return a.blockNumber < b.blockNumber ? -1 : 1;
      return a.logIndex < b.logIndex ? -1 : 1;
    });

    for (const log of ordered) {
      const key = `${String(log.transactionHash).toLowerCase()}:${BigInt(log.logIndex)}`;
      if (processed.has(key)) continue;
      const decoded = decodeCheckedInLog(log);
      aggregateCheckedIn(decoded, records);
      processed.add(key);
    }

    cursor = batchEnd + 1n;
    if (onProgress) onProgress({ nextBlock: cursor, records, processed });
  }

  return {
    nextBlock: cursor,
    records,
    processed,
    snapshot: {
      nextBlock: cursor.toString(),
      records: [...records.values()],
      processed: [...processed]
    }
  };
}

export { checkedInEvent, checkedInAbi, encodeEventTopics };
