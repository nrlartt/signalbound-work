import { parseAbiItem, decodeEventLog, getAddress } from 'viem';

export const POOL_MANAGER_ADDRESS = '0xE03A1074c86CFeDd5C142C4F04F1a1536e203543';
export const START_BLOCK = 12408000n;
export const SEPOLIA_CHAIN_ID = 11155111;
export const INITIALIZE_EVENT = parseAbiItem(
  'event Initialize(bytes32 indexed id, address indexed currency0, address indexed currency1, uint24 fee, int24 tickSpacing, address hooks, uint160 sqrtPriceX96, int24 tick)'
);

export function decodeInitializeLog(log) {
  const decoded = decodeEventLog({
    abi: [INITIALIZE_EVENT],
    data: log.data,
    topics: log.topics,
    strict: true
  });
  const args = decoded.args;
  return {
    blockNumber: Number(log.blockNumber),
    txHash: log.transactionHash,
    logIndex: Number(log.logIndex),
    poolId: args.id,
    currency0: getAddress(args.currency0),
    currency1: getAddress(args.currency1),
    fee: Number(args.fee),
    tickSpacing: Number(args.tickSpacing),
    hooks: getAddress(args.hooks),
    tick: Number(args.tick)
  };
}
