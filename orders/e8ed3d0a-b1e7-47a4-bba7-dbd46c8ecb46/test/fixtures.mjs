import { encodeEventTopics, encodeAbiParameters } from 'viem';
import { INITIALIZE_EVENT } from '../src/decode.mjs';

export const event = INITIALIZE_EVENT;

export const topicsFor = (id, currency0, currency1) =>
  encodeEventTopics({ abi: [event], args: { id, currency0, currency1 } });

export const dataFor = (fee, tickSpacing, hooks, sqrtPriceX96, tick) =>
  encodeAbiParameters(
    [{ type: 'uint24' }, { type: 'int24' }, { type: 'address' }, { type: 'uint160' }, { type: 'int24' }],
    [fee, tickSpacing, hooks, sqrtPriceX96, tick]
  );

export const makeLog = (overrides = {}) => ({
  address: '0xE03A1074c86CFeDd5C142C4F04F1a1536e203543',
  blockNumber: 12408000n,
  transactionHash: '0x' + '11'.repeat(32),
  logIndex: 0,
  topics: topicsFor('0x' + 'aa'.repeat(32), '0x' + '11'.repeat(20), '0x' + '22'.repeat(20)),
  data: dataFor(3000, 60, '0x' + '33'.repeat(20), 1n << 96n, -10n),
  ...overrides
});
