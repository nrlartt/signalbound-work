import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from 'viem';

export const APPROVAL_EVENT = parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)');

export const CHAIN_ID_SEPOLIA = 11155111;
export const USDC_SEPOLIA = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const ANCHOR_BLOCK = 12416000n;

export const OWNER_A = '0x00000000000000000000000000000000000000a1';
export const OWNER_B = '0x00000000000000000000000000000000000000b2';
export const SPENDER_X = '0x0000000000000000000000000000000000000c01';
export const SPENDER_Y = '0x0000000000000000000000000000000000000d02';

export function makeApprovalLog({ owner, spender, value, blockNumber, txHash, logIndex }) {
  const topics = encodeEventTopics({
    abi: [APPROVAL_EVENT],
    args: { owner, spender }
  });
  const data = encodeAbiParameters([{ type: 'uint256' }], [value]);
  return {
    address: USDC_SEPOLIA,
    topics,
    data,
    blockNumber,
    transactionHash: txHash,
    logIndex
  };
}

export const LOG_1 = makeApprovalLog({
  owner: OWNER_A,
  spender: SPENDER_X,
  value: 1000000n,
  blockNumber: 12416000n,
  txHash: '0x1111111111111111111111111111111111111111111111111111111111111111',
  logIndex: 0n
});

export const LOG_2 = makeApprovalLog({
  owner: OWNER_B,
  spender: SPENDER_X,
  value: 2500000n,
  blockNumber: 12416005n,
  txHash: '0x2222222222222222222222222222222222222222222222222222222222222222',
  logIndex: 1n
});

export const LOG_3_REVOKE = makeApprovalLog({
  owner: OWNER_A,
  spender: SPENDER_Y,
  value: 0n,
  blockNumber: 12416010n,
  txHash: '0x3333333333333333333333333333333333333333333333333333333333333333',
  logIndex: 0n
});

export const LOG_4 = makeApprovalLog({
  owner: OWNER_B,
  spender: SPENDER_Y,
  value: 123456789n,
  blockNumber: 12416020n,
  txHash: '0x4444444444444444444444444444444444444444444444444444444444444444',
  logIndex: 2n
});

export function makeStubClient({ chainId = CHAIN_ID_SEPOLIA, finalizedBlock, logsByRange, failOnce = null }) {
  const calls = [];
  let failOnceUsed = false;
  return {
    calls,
    async getChainId() {
      calls.push({ method: 'getChainId' });
      return chainId;
    },
    async getBlock({ blockTag }) {
      calls.push({ method: 'getBlock', blockTag });
      if (blockTag !== 'finalized') throw new Error(`unsupported blockTag ${String(blockTag)}`);
      return { number: finalizedBlock };
    },
    async getLogs({ address, event, fromBlock, toBlock }) {
      calls.push({ method: 'getLogs', address, fromBlock, toBlock });
      if (failOnce && !failOnceUsed) {
        const matchFrom = failOnce.fromBlock === undefined || fromBlock === failOnce.fromBlock;
        const matchTo = failOnce.toBlock === undefined || toBlock === failOnce.toBlock;
        if (matchFrom && matchTo) {
          failOnceUsed = true;
          throw failOnce.error;
        }
      }
      const key = `${fromBlock.toString()}:${toBlock.toString()}`;
      const handler = logsByRange[key];
      if (typeof handler === 'function') {
        return handler({ address, event, fromBlock, toBlock });
      }
      return handler ?? [];
    }
  };
}
