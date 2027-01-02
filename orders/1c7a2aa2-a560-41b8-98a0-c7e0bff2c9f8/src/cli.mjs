import { pathToFileURL } from 'node:url';
import { runIndexer } from './indexer.mjs';

async function main() {
  const env = process.env;
  const cursorPath = env.CURSOR_PATH || null;
  const chunkSize = env.CHUNK_SIZE ? BigInt(env.CHUNK_SIZE) : undefined;
  const snap = await runIndexer(env, null, { cursorPath, chunkSize });
  process.stdout.write(JSON.stringify(snap) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
