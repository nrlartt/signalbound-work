import { encodeAbiParameters, encodeEventTopics } from 'viem';
import { WETH_ADDRESS, WITHDRAWAL_EVENT } from './index.mjs';

export function makeLog({
  src,
  wad,
  blockNumber = 1n,
  logIndex = 0n,
  transactionHash = '0x1111111111111111111111111111111111111111111111111111111111111111'
}) {
  const topics = encodeEventTopics({
    abi: [WITHDRAWAL_EVENT],
    args: { src }
  });
  const data = encodeAbiParameters([{ type: 'uint256' }], [wad]);
  return {
    address: WETH_ADDRESS,
    topics,
    data,
    blockNumber,
    logIndex,
    transactionHash
  };
}
