import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { scanApprovals } from './scanner.mjs';

export function parseArgs(argv) {
  const args = { output: null, end: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--output') {
      const value = argv[i + 1];
      if (!value) throw new Error('--output requires a directory path');
      args.output = value;
      i += 1;
    } else if (arg === '--end') {
      const value = argv[i + 1];
      if (!value) throw new Error('--end requires a block number');
      args.end = value;
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

export function getRpcUrl(env = process.env) {
  const value = env.OZONE_RPC_URL || env.RPC_URL;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('OZONE_RPC_URL (or RPC_URL) environment variable is required');
  }
  return value.trim();
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv);
  if (args.help) {
    return {
      usage: 'node src/index.mjs --output <dir> [--end <blockNumber>]'
    };
  }
  if (!args.output) {
    throw new Error('--output <dir> is required');
  }
  const rpcUrl = getRpcUrl(env);
  const outputDir = path.resolve(args.output);
  await mkdir(outputDir, { recursive: true });

  const client = createPublicClient({
    chain: sepolia,
    transport: http(rpcUrl)
  });

  const result = await scanApprovals({
    client,
    outputDir,
    endBlock: args.end ?? undefined
  });
  return result;
}

const isEntrypoint = (() => {
  if (!process.argv[1]) return false;
  return import.meta.url === pathToFileURL(process.argv[1]).href;
})();

if (isEntrypoint) {
  main().then((result) => {
    if (result && result.usage) {
      process.stdout.write(result.usage + '\n');
      return;
    }
    process.stdout.write(JSON.stringify(result) + '\n');
  }).catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(message + '\n');
    process.exitCode = 1;
  });
}
