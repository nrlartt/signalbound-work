import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeEventTopics, encodeAbiParameters, parseAbiItem } from 'viem';
import { decodeModifyLiquidity } from '../src/decode.mjs';

const event = parseAbiItem(
  'event ModifyLiquidity(bytes32 indexed id, address indexed sender, int24 tickLower, int24 tickUpper, int256 liquidityDelta, bytes32 salt)'
);

function makeLog(overrides = {}) {
  const id = '0x' + '11'.repeat(32);
  const sender = '0x' + '22'.repeat(20);
  const topics = encodeEventTopics({ abi: [event], args: { id, sender } });
  const data = encodeAbiParameters(
    [{ type: 'int24' }, { type: 'int24' }, { type: 'int256' }, { type: 'bytes32' }],
    [-100, 100, 5000n, '0x' + '33'.repeat(32)]
  );
  return {
    blockNumber: 12409000n,
    transactionHash: '0x' + 'aa'.repeat(32),
    logIndex: 0,
    data,
    topics,
    ...overrides
  };
}

test('decodes ModifyLiquidity', () => {
  const r = decodeModifyLiquidity(makeLog());
  assert.equal(r.tickLower, -100);
  assert.equal(r.tickUpper, 100);
  assert.equal(r.liquidityDelta, '5000');
  assert.equal(r.isAdd, true);
  assert.equal(r.blockNumber, '12409000');
  assert.equal(r.logIndex, 0);
  assert.equal(r.poolId, '0x' + '11'.repeat(32));
  assert.equal(r.sender, '0x' + '22'.repeat(20));
  assert.equal(r.txHash, '0x' + 'aa'.repeat(32));
});

test('negative liquidity is remove', () => {
  const data = encodeAbiParameters(
    [{ type: 'int24' }, { type: 'int24' }, { type: 'int256' }, { type: 'bytes32' }],
    [-100, 100, -5000n, '0x' + '33'.repeat(32)]
  );
  const r = decodeModifyLiquidity({ ...makeLog(), data });
  assert.equal(r.isAdd, false);
  assert.equal(r.liquidityDelta, '-5000');
});
