import { decodeEventLog, parseAbiItem } from 'viem';

// RPC endpoint is read from an environment variable (OZONE_RPC_URL preferred, RPC_URL accepted).
export function getRpcUrl(env = process.env) {
  const value = env.OZONE_RPC_URL || env.RPC_URL;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('OZONE_RPC_URL (or RPC_URL) environment variable is required');
  }
  return value.trim();
}

const endpoint = process.env.OZONE_RPC_URL || process.env.RPC_URL;
export const RPC_URL_ENV = endpoint;

export const APPROVAL_EVENT = parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)');

export function normalizeHexQuantity(value, name) {
  if (typeof value === 'bigint') {
    if (value < 0n) throw new Error(`Invalid ${name}`);
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || value < 0) throw new Error(`Invalid ${name}`);
    return BigInt(value);
  }
  if (typeof value === 'string') {
    if (/^0x[0-9a-fA-F]+$/.test(value) || /^[0-9]+$/.test(value)) {
      const parsed = BigInt(value);
      if (parsed < 0n) throw new Error(`Invalid ${name}`);
      return parsed;
    }
  }
  throw new Error(`Invalid ${name}`);
}

export function decodeApprovalLog(log) {
  const decoded = decodeEventLog({
    abi: [APPROVAL_EVENT],
    data: log.data,
    topics: log.topics,
    strict: true
  });
  const value = decoded.args.value;
  if (typeof value !== 'bigint' || value < 0n) {
    throw new Error('Approval value must be a non-negative bigint');
  }
  const blockNumber = normalizeHexQuantity(log.blockNumber, 'blockNumber');
  const logIndex = normalizeHexQuantity(log.logIndex, 'logIndex');
  const txHash = log.transactionHash ?? log.txHash;
  if (typeof txHash !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(txHash)) {
    throw new Error('Invalid transactionHash');
  }
  return {
    blockNumber: blockNumber.toString(),
    txHash: txHash.toLowerCase(),
    logIndex: logIndex.toString(),
    owner: decoded.args.owner.toLowerCase(),
    spender: decoded.args.spender.toLowerCase(),
    rawValue: value.toString(),
    usdc6Decimal: formatUsdc6(value),
    isRevoke: value === 0n
  };
}

export function formatUsdc6(value) {
  if (typeof value !== 'bigint' || value < 0n) throw new Error('USDC value must be a non-negative bigint');
  const whole = value / 1000000n;
  const fraction = value % 1000000n;
  return `${whole}.${fraction.toString().padStart(6, '0')}`;
}
