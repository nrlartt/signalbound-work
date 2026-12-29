import { encodeEventTopics, encodeAbiParameters, parseAbiItem } from 'viem';

export const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const APPROVAL_EVENT = parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)');

export const OWNER_A = '0x00000000000000000000000000000000000000a1';
export const SPENDER_B = '0x00000000000000000000000000000000000000b2';
export const SPENDER_C = '0x00000000000000000000000000000000000000c3';
export const OWNER_D = '0x00000000000000000000000000000000000000d4';

export const TX1 = '0x1111111111111111111111111111111111111111111111111111111111111111';
export const TX2 = '0x2222222222222222222222222222222222222222222222222222222222222222';
export const TX3 = '0x3333333333333333333333333333333333333333333333333333333333333333';
export const TX4 = '0x4444444444444444444444444444444444444444444444444444444444444444';

export function makeApprovalLog({ owner, spender, value, blockNumber, logIndex, transactionHash }) {
  const topics = encodeEventTopics({
    abi: [APPROVAL_EVENT],
    args: { owner, spender },
  });
  const data = encodeAbiParameters([{ type: 'uint256' }], [value]);
  return {
    address: USDC_ADDRESS,
    topics,
    data,
    blockNumber,
    logIndex,
    transactionHash,
  };
}
