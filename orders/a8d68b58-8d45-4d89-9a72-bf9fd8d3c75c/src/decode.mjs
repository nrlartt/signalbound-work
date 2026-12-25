import { parseAbiItem, decodeEventLog } from 'viem';

export const MODIFY_LIQUIDITY_EVENT = parseAbiItem(
  'event ModifyLiquidity(bytes32 indexed id, address indexed sender, int24 tickLower, int24 tickUpper, int256 liquidityDelta, bytes32 salt)'
);

export const CHAIN_ID = 11155111;
export const POOL_MANAGER = '0xE03A1074c86CFeDd5C142C4F04F1a1536e203543';
export const START_BLOCK = 12409000n;
export const MAX_WINDOW = 2000n;

export function decodeModifyLiquidity(log) {
  const decoded = decodeEventLog({
    abi: [MODIFY_LIQUIDITY_EVENT],
    data: log.data,
    topics: log.topics,
    strict: true
  });
  const { id, sender, tickLower, tickUpper, liquidityDelta, salt } = decoded.args;
  const blockNumber = typeof log.blockNumber === 'bigint' ? log.blockNumber.toString() : String(log.blockNumber);
  const logIndex = typeof log.logIndex === 'bigint' ? Number(log.logIndex) : log.logIndex;
  return {
    blockNumber,
    txHash: log.transactionHash,
    logIndex,
    poolId: id,
    sender,
    tickLower: Number(tickLower),
    tickUpper: Number(tickUpper),
    liquidityDelta: liquidityDelta.toString(),
    isAdd: liquidityDelta > 0n,
    salt
  };
}

export function isDuplicate(existing, candidate) {
  return existing.some((r) => r.txHash === candidate.txHash && r.logIndex === candidate.logIndex);
}
