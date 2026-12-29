import { encodeEventTopics, encodeAbiParameters, parseAbiItem } from 'viem';

export const ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
export const SRC = '0x1111111111111111111111111111111111111111';
export const SRC2 = '0x2222222222222222222222222222222222222222';
export const WITHDRAWAL_EVENT = parseAbiItem('event Withdrawal(address indexed src,uint256 wad)');
export const FINALIZED_BLOCK = 12434999n;
export const LATEST_BLOCK = 99999999n;

export function makeLog({ blockNumber, wad, logIndex = 0, src = SRC, txBlock = blockNumber }) {
  const topics = encodeEventTopics({ abi: [WITHDRAWAL_EVENT], args: { src } });
  const data = encodeAbiParameters([{ type: 'uint256' }], [wad]);
  return {
    address: ADDRESS,
    blockNumber: '0x' + blockNumber.toString(16),
    transactionHash: `0x${txBlock.toString(16).padStart(64, '0')}`,
    logIndex,
    data,
    topics
  };
}

export function makeClient({ logsByRange = new Map(), failRanges = new Set(), chainId = 11155111, finalized = FINALIZED_BLOCK, latest = LATEST_BLOCK } = {}) {
  const calls = { getBlockNumber: 0, getBlock: 0, getLogs: [] };
  return {
    calls,
    async getChainId() {
      return chainId;
    },
    async getBlockNumber() {
      calls.getBlockNumber += 1;
      return latest;
    },
    async getBlock({ blockTag } = {}) {
      calls.getBlock += 1;
      if (blockTag === 'finalized') return { number: finalized };
      throw new Error(`unexpected blockTag: ${String(blockTag)}`);
    },
    async getLogs({ fromBlock, toBlock }) {
      const key = `${fromBlock.toString()}-${toBlock.toString()}`;
      calls.getLogs.push(key);
      if (failRanges.has(key)) throw new Error('provider error');
      return logsByRange.get(key) ?? [];
    }
  };
}
