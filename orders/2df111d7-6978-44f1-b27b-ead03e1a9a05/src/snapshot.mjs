import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function loadSnapshot(path) {
  if (!path) return { nextBlock: null, records: new Map(), processed: new Set() };
  try {
    const raw = await readFile(path, 'utf8');
    const parsed = JSON.parse(raw);
    const records = new Map((parsed.records ?? []).map((record) => [record.address, record]));
    const processed = new Set(parsed.processed ?? []);
    return {
      nextBlock: parsed.nextBlock == null ? null : BigInt(parsed.nextBlock),
      records,
      processed
    };
  } catch (error) {
    if (error.code === 'ENOENT') return { nextBlock: null, records: new Map(), processed: new Set() };
    throw error;
  }
}

export async function saveSnapshot(path, snapshot) {
  if (!path) return;
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  const body = JSON.stringify({
    nextBlock: snapshot.nextBlock == null ? null : snapshot.nextBlock.toString(),
    records: [...snapshot.records.values()],
    processed: [...snapshot.processed]
  }, null, 2);
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, path);
}
