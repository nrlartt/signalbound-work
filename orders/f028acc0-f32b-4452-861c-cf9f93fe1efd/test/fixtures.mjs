import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from 'viem';

export const TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)',
);

export const CHAIN_ID = 11155111;
export const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
export const START_BLOCK = 12433400n;

export const ADDRESS_A = '0x00000000000000000000000000000000000000a1';
export const ADDRESS_B = '0x00000000000000000000000000000000000000b2';
export const ADDRESS_C = '0x00000000000000000000000000000000000000c3';

function makeTransferLog({ blockNumber, blockHash, transactionHash, logIndex, from, to, value }) {
  const topics = encodeEventTopics({
    abi: [TRANSFER_EVENT],
    eventName: 'Transfer',
    args: { from, to },
  });
  const data = encodeAbiParameters([{ type: 'uint256', name: 'value' }], [value]);
  return {
    address: USDC_ADDRESS,
    blockNumber,
    blockHash,
    transactionHash,
    logIndex,
    topics,
    data,
    removed: false,
  };
}

export const LOG_1 = makeTransferLog({
  blockNumber: 12433400n,
  blockHash: '0xaaa0000000000000000000000000000000000000000000000000000000000001',
  transactionHash: '0xbbb0000000000000000000000000000000000000000000000000000000000001',
  logIndex: 0,
  from: ADDRESS_A,
  to: ADDRESS_B,
  value: 1000000n,
});

export const LOG_2 = makeTransferLog({
  blockNumber: 12433401n,
  blockHash: '0xaaa0000000000000000000000000000000000000000000000000000000000002',
  transactionHash: '0xbbb0000000000000000000000000000000000000000000000000000000000002',
  logIndex: 0,
  from: ADDRESS_B,
  to: ADDRESS_C,
  value: 2500000n,
});

export const DUPLICATE_LOG = { ...LOG_1 };
