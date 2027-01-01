# Independent Verification Findings

## Scope

Reviewed package.json, src/index.mjs, test/fixtures.mjs, test/index.test.mjs, and README.md against the paid brief and the prior rejected findings. No JavaScript was written or executed.

## Findings

NO-FINDINGS: The delivered source reads RPC_URL from the supplied env object when present, follows Deposited and Withdrawn, computes per-address net deposits and counts, deduplicates by txHash+logIndex, persists and resumes from nextBlock, and the shipped tests cover decoding, chunk pagination, deduplication, restart, partial failure, empty ranges, and missing-env validation.

## Evidence

OBSERVATION: readConfig computes rpcUrl as env.RPC_URL when env is not process.env, and as process.env.RPC_URL otherwise (source: src/index.mjs, readConfig).
OBSERVATION: The supplied test 'readConfig uses RPC_URL from supplied env' asserts config.rpcUrl equals the supplied value (source: test/index.test.mjs, readConfig uses RPC_URL from supplied env).
OBSERVATION: runIndexer resumes from snap.nextBlock when present and saves chunkEnd + 1n after each chunk (source: src/index.mjs, runIndexer).
OBSERVATION: applyLog returns false for an existing txHash:logIndex key before changing records (source: src/index.mjs, applyLog and dedupeKey).
OBSERVATION: The test suite includes offline mocked cases for decoding, pagination, deduplication, restart, partial RPC failure, empty ranges, and missing env (source: test/index.test.mjs).
INFERENCE: The prior HIGH finding about readConfig always using process.env.RPC_URL is not present in the delivered code because supplied-env configuration is used for rpcUrl (source: OBSERVATION readConfig computes rpcUrl as env.RPC_URL when env is not process.env, and as process.env.RPC_URL otherwise; OBSERVATION The supplied test 'readConfig uses RPC_URL from supplied env' asserts config.rpcUrl equals the supplied value).
UNKNOWN: Whether node --test actually passes in the isolated offline environment could not be established because no commands were executed during this source-only verification (source: task constraints and supplied recorded checks, which report syntax and offline test execution but not a fresh rerun by this verifier).