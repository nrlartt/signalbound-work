import { createPublicClient, http } from 'viem';
import { pathToFileURL } from 'node:url';
import { loadSnapshot, saveSnapshot } from './snapshot.mjs';
import { scanCheckedInEvents } from './scan.mjs';

export async function main() {
  const rpcUrl = process.env.RPC_URL;
  const contractAddress = process.env.CONTRACT_ADDRESS;
  const fromBlock = process.env.FROM_BLOCK;
  const toBlock = process.env.TO_BLOCK;
  if (!rpcUrl || !contractAddress || fromBlock == null || toBlock == null) {
    throw new Error('RPC_URL, CONTRACT_ADDRESS, FROM_BLOCK, and TO_BLOCK are required');
  }

  const client = createPublicClient({ transport: http(rpcUrl) });
  const statePath = process.env.STATE_FILE;
  const state = await loadSnapshot(statePath);
  const result = await scanCheckedInEvents(client, {
    address: contractAddress,
    fromBlock,
    toBlock,
    state,
    retryDelayMs: 0
  });
  await saveSnapshot(statePath, result);
  process.stdout.write(`${JSON.stringify(result.snapshot, null, 2)}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
