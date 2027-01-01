import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from 'viem';

export const DEPOSITED = parseAbiItem('event Deposited(address,uint256)');
export const WITHDRAWN = parseAbiItem('event Withdrawn(address,uint256)');

export const ADDR_A = '0x00000000000000000000000000000000000000a1';
export const ADDR_B = '0x00000000000000000000000000000000000000b2';
export const CONTRACT = '0x00000000000000000000000000000000000000c3';

export function makeDepositedLog({ address, amount, blockNumber, transactionHash, logIndex }) {
  const topics = encodeEventTopics({ abi: [DEPOSITED] });
  const data = encodeAbiParameters(
    [{ type: 'address' }, { type: 'uint256' }],
    [address, amount]
  );
  return {
    address: CONTRACT,
    topics,
    data,
    blockNumber,
    transactionHash,
    logIndex,
  };
}

export function makeWithdrawnLog({ address, amount, blockNumber, transactionHash, logIndex }) {
  const topics = encodeEventTopics({ abi: [WITHDRAWN] });
  const data = encodeAbiParameters(
    [{ type: 'address' }, { type: 'uint256' }],
    [address, amount]
  );
  return {
    address: CONTRACT,
    topics,
    data,
    blockNumber,
    transactionHash,
    logIndex,
  };
}
