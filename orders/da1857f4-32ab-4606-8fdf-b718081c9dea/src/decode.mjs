import { parseAbiItem, decodeEventLog } from 'viem';

export const APPROVAL_EVENT = parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)');
export const APPROVAL_ABI = [APPROVAL_EVENT];

export function decodeApprovalLog(log) {
  const decoded = decodeEventLog({ abi: APPROVAL_ABI, data: log.data, topics: log.topics, strict: true });
  const owner = decoded.args.owner;
  const spender = decoded.args.spender;
  const value = decoded.args.value;
  return {
    blockNumber: Number(log.blockNumber),
    txHash: log.transactionHash,
    logIndex: Number(log.logIndex),
    owner,
    spender,
    rawValue: value.toString(),
    isRevoke: value === 0n
  };
}

export function isRevoke(value) {
  return value === 0n;
}
