import { pathToFileURL } from 'node:url';
import { runCli } from './indexer.mjs';

export async function main(argv = process.argv.slice(2), env = process.env) {
  try {
    await runCli(argv, env, console);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${message}`);
    process.exitCode = 1;
  }
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  await main();
}
