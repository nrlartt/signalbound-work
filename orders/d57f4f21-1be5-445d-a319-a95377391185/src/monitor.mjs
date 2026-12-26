import { readFileSync } from 'node:fs';

const endpoint = process.env.POSTA_SEPOLIA_RPC;

export function parseArgs(argv) {
  const args = { oneshot: false, fixture: null, blocks: 12, feeLimitGwei: 28 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--oneshot') args.oneshot = true;
    else if (a === '--fixture-json') { args.fixture = argv[++i]; }
    else if (a === '--blocks') { args.blocks = Number(argv[++i]); }
    else if (a === '--fee-limit-gwei') { args.feeLimitGwei = Number(argv[++i]); }
  }
  return args;
}

export function evaluateBlocks(blocks, feeLimitGwei) {
  const tags = [];
  let maxGap = 0;
  for (let i = 1; i < blocks.length; i++) {
    const gap = Number(blocks[i-1].timestamp) - Number(blocks[i].timestamp);
    if (gap > maxGap) maxGap = gap;
  }
  if (maxGap > 25) tags.push('inter-block-gap');
  const maxFee = Math.max(...blocks.map(b => Number(b.baseFeePerGas) / 1e9));
  if (maxFee > feeLimitGwei) tags.push('base-fee');
  let run = 0, maxRun = 0;
  for (const b of blocks) {
    const ratio = Number(b.gasUsed) / Number(b.gasLimit);
    if (ratio < 0.08) { run++; if (run > maxRun) maxRun = run; }
    else run = 0;
  }
  if (maxRun >= 3) tags.push('consecutive-low-gas');
  const state = tags.length === 0 ? 'ok' : (tags.length >= 2 ? 'alarm' : 'warn');
  return { state, tags, maxGap, maxFeeGwei: maxFee, maxLowGasRun: maxRun, blockCount: blocks.length };
}

export function readFailureState(consecutiveFailures) {
  if (consecutiveFailures >= 3) return { state: 'alarm', tags: ['consecutive-read-failures'] };
  if (consecutiveFailures > 0) return { state: 'warn', tags: ['read-failure'] };
  return { state: 'ok', tags: [] };
}

async function fetchBlocks(n) {
  if (!endpoint) throw new Error('configuration error: POSTA_SEPOLIA_RPC is not set');
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBlockByNumber', params: ['latest', false] }),
    signal: AbortSignal.timeout(15000)
  });
  const latest = await res.json();
  const num = parseInt(latest.result.number, 16);
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBlockByNumber', params: ['0x' + (num - i).toString(16), false] }),
      signal: AbortSignal.timeout(15000)
    });
    const j = await r.json();
    out.push({ number: parseInt(j.result.number,16), timestamp: parseInt(j.result.timestamp,16), baseFeePerGas: parseInt(j.result.baseFeePerGas,16), gasUsed: parseInt(j.result.gasUsed,16), gasLimit: parseInt(j.result.gasLimit,16) });
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let consecutiveFailures = 0;
  const runOnce = async () => {
    let blocks;
    try {
      if (args.fixture) {
        const raw = JSON.parse(readFileSync(args.fixture, 'utf8'));
        blocks = raw.map(b => ({
          number: typeof b.number === 'string' ? parseInt(b.number,16) : b.number,
          timestamp: typeof b.timestamp === 'string' ? parseInt(b.timestamp,16) : b.timestamp,
          baseFeePerGas: typeof b.baseFeePerGas === 'string' ? parseInt(b.baseFeePerGas,16) : b.baseFeePerGas,
          gasUsed: typeof b.gasUsed === 'string' ? parseInt(b.gasUsed,16) : b.gasUsed,
          gasLimit: typeof b.gasLimit === 'string' ? parseInt(b.gasLimit,16) : b.gasLimit
        }));
      } else {
        blocks = await fetchBlocks(args.blocks);
      }
      consecutiveFailures = 0;
    } catch (e) {
      consecutiveFailures++;
      const rf = readFailureState(consecutiveFailures);
      console.log(JSON.stringify(rf));
      if (args.oneshot) process.exit(rf.state === 'alarm' ? 2 : 0);
      return;
    }
    const result = evaluateBlocks(blocks.slice(0, args.blocks), args.feeLimitGwei);
    console.log(JSON.stringify(result));
    if (args.oneshot) process.exit(result.state === 'alarm' ? 2 : 0);
  };
  await runOnce();
  if (!args.oneshot) {
    const iv = setInterval(runOnce, 30000);
    process.on('SIGINT', () => { clearInterval(iv); process.exit(0); });
    process.on('SIGTERM', () => { clearInterval(iv); process.exit(0); });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
