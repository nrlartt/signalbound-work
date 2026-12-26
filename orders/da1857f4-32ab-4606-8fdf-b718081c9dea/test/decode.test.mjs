import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeApprovalLog } from '../src/decode.mjs';
import { encodeEventTopics, encodeAbiParameters } from 'viem';
import { parseAbiItem } from 'viem';

const event = parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)');

function makeLog(value) {
  const owner = '0x1111111111111111111111111111111111111111';
  const spender = '0x2222222222222222222222222222222222222222';
  const topics = encodeEventTopics({ abi: [event], args: { owner, spender } });
  const data = encodeAbiParameters([{ type: 'uint256' }], [value]);
  return { blockNumber: 12414000n, transactionHash: '0x' + 'ab'.repeat(32), logIndex: 0n, data, topics };
}

test('decode approval', () => {
  const log = makeLog(5n);
  const r = decodeApprovalLog(log);
  assert.equal(r.rawValue, '5');
  assert.equal(r.isRevoke, false);
});

test('decode revoke', () => {
  const log = makeLog(0n);
  const r = decodeApprovalLog(log);
  assert.equal(r.isRevoke, true);
});
