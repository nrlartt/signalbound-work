import test from 'node:test';
import assert from 'node:assert/strict';

import { getRpcUrl } from '../src/decode.mjs';

test('decode endpoint resolution prefers OZONE_RPC_URL over RPC_URL (F1)', () => {
  const env = {
    OZONE_RPC_URL: '  https://ozone.example/rpc  ',
    RPC_URL: 'https://fallback.example/rpc'
  };
  assert.equal(getRpcUrl(env), 'https://ozone.example/rpc');
});

test('decode endpoint resolution falls back to RPC_URL (F1)', () => {
  const env = {
    RPC_URL: 'https://fallback.example/rpc'
  };
  assert.equal(getRpcUrl(env), 'https://fallback.example/rpc');
});
