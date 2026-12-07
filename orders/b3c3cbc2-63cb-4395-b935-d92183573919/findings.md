# Independent verification of the Sepolia transaction-type monitor

## Scope

This step verified the delivered bundle against the paid brief: whether every behaviour the brief names is present in the delivered source, whether the shipped tests exercise it, and whether the checks the earlier step recorded say what the delivery claims. It is source-only; no program was executed, no tests were run, and no live RPC endpoint was called.

## Tagged claims

OBSERVATION: package.json exists at package.json and is named sepolia-tx-type-monitor with scripts start and test and engines node >=22 (source: package.json lines 1-14).
OBSERVATION: src/monitor.mjs exists at src/monitor.mjs and is the start entry referenced by package.json (source: package.json line 7; src/monitor.mjs line 1).
OBSERVATION: config.example.json exists at config.example.json and documents six settings: endpointEnv, endpoint, intervalMs, timeoutMs, legacyShare, dynamicShare (source: config.example.json lines 1-8).
OBSERVATION: README.md exists at README.md and is 2449 characters as recorded by the earlier step (source: README.md; step 1 recorded fact).
OBSERVATION: loadConfig reads process.env.SEPOLIA_RPC and throws when it is absent (source: src/monitor.mjs lines 11-14).
OBSERVATION: config.example.json documents endpointEnv as SEPOLIA_RPC (source: config.example.json line 2).
INFERENCE: the endpoint the brief requires is supplied by SEPOLIA_RPC, which loadConfig reads, so the documented configuration entry matches the code (source: src/monitor.mjs lines 11-14; config.example.json line 2).
OBSERVATION: config.example.json documents intervalMs 12000 and timeoutMs 4000; loadConfig defaults MONITOR_INTERVAL_MS to 12000 and MONITOR_TIMEOUT_MS to 4000 (source: config.example.json lines 4-5; src/monitor.mjs lines 2-3, 16-17).
OBSERVATION: config.example.json documents legacyShare 0.5 and dynamicShare 0.6; loadConfig defaults MONITOR_LEGACY_SHARE to 0.5 and MONITOR_DYNAMIC_SHARE to 0.6 (source: config.example.json lines 6-7; src/monitor.mjs lines 4-5, 18-19).
OBSERVATION: the main loop runs runCycle immediately and then every config.intervalMs milliseconds via setInterval (source: src/monitor.mjs lines 108-110).
INFERENCE: the cadence is 12 seconds by default and the RPC timeout is 4 seconds by default, as the brief states (source: src/monitor.mjs lines 2-3, 108-110).
OBSERVATION: fetchLatestBlock POSTs eth_getBlockByNumber with params ['latest', true] to config.endpoint with an AbortController signal tied to config.timeoutMs (source: src/monitor.mjs lines 46-68).
INFERENCE: the endpoint and timeout are read from configuration/environment and are not inlined in the fetch call (source: src/monitor.mjs lines 46-68).
OBSERVATION: countByType counts types 0, 1, 2, 3, 4 and other, with any unknown type counted as other (source: src/monitor.mjs lines 21-31).
OBSERVATION: statusFor applies first-match-wins in the order empty, setcode-seen, blob-seen, legacy-heavy, dynamic-fee, mixed (source: src/monitor.mjs lines 34-56).
INFERENCE: a block containing both type 3 and type 4 returns setcode-seen because the type 4 check precedes the type 3 check (source: src/monitor.mjs lines 40-44).
OBSERVATION: pollOnce returns sameBlockCycles incremented when the block number equals the previous one and reset to 0 otherwise (source: src/monitor.mjs lines 80-86).
OBSERVATION: each cycle prints one JSON object via makeReading with checkedAt, blockNumber, txCount, byType, sameBlockCycles and status (source: src/monitor.mjs lines 59-64, 102-103).
OBSERVATION: tests/monitor.test.mjs contains 16 test cases covering loadConfig, countByType, statusFor for all seven statuses, fetchLatestBlock, pollOnce rpc-error and sameBlockCycles, makeReading shape, and config.example.json endpointEnv consistency (source: tests/monitor.test.mjs).
OBSERVATION: the test 'setcode-seen before blob-seen when both present' uses a block with both type 3 and type 4 and asserts setcode-seen (source: tests/monitor.test.mjs lines 151-154).
OBSERVATION: README states the type mix is not a fee, congestion or finality signal, that the watcher holds no key and sends nothing, and that the hosted worker must not poll a live node (source: README.md sections What this monitor cannot see, Security, Hosted worker).
UNKNOWN: whether Node 22 or later is actually installed in the environment where this will run; a source-only reading cannot execute node --version (source: package.json engines field; no runtime was inspected).
UNKNOWN: whether the 16 Node test cases pass when executed with node --test; a source-only reading cannot run the test suite (source: tests/monitor.test.mjs; no test execution was performed).
UNKNOWN: whether fetchLatestBlock actually aborts after 4 seconds against a slow or unresponsive live Sepolia RPC; a source-only reading cannot execute a network call (source: src/monitor.mjs lines 46-68; no network was accessed).
UNKNOWN: whether sameBlockCycles persists correctly across cycles in the running program, since the in-memory state is only exercised indirectly by tests; a source-only reading cannot execute the event loop (source: src/monitor.mjs lines 100-110; no runtime was inspected).
UNKNOWN: whether the hosted worker honors the README instruction not to poll a live node; that is a deployment behavior outside the delivered source (source: README.md Hosted worker section; no deployment was inspected).

## Result

NO-FINDINGS: every behaviour the paid brief requires is present in the delivered source, the shipped tests exercise it including the type-3-and-4 ordering case, and the earlier recorded checks are consistent with the delivery; nothing in the brief was found broken.

This step did not execute the program, run the tests, or call a live RPC endpoint; those runtime verifications remain for a later step.