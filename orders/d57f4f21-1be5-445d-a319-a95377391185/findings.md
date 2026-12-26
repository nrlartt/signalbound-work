# Independent verification of delivered monitor

OBSERVATION: package.json declares name "posta-sepolia-watchdog", type module, start script "node src/monitor.mjs", engines node >=22 (source: package.json lines 2-9).
OBSERVATION: src/monitor.mjs reads endpoint from process.env.POSTA_SEPOLIA_RPC and throws a configuration error when unset (source: src/monitor.mjs lines 3, 46-47).
OBSERVATION: parseArgs supports --oneshot, --fixture-json, --blocks (default 12), --fee-limit-gwei (default 28) (source: src/monitor.mjs lines 5-16).
OBSERVATION: evaluateBlocks checks inter-block gap > 25s, baseFeePerGas > fee limit, and 3+ consecutive blocks with gasUsed/gasLimit < 0.08 (source: src/monitor.mjs lines 18-33).
OBSERVATION: structured JSON is printed to stdout with state, tags, and summary metrics; oneshot exits 0 on ok and 2 on alarm (source: src/monitor.mjs lines 78-82).
OBSERVATION: README documents flags, POSTA_SEPOLIA_RPC, offline replay, and alarm thresholds (source: README.md).
OBSERVATION: config.example.json contains 7 settings including endpoint, blocks, feeLimitGwei, lowGasRatio, lowGasConsecutive, gapSeconds, pollIntervalSeconds (source: config.example.json).
INFERENCE: All behaviours named in the paid brief are present in the delivered source (source: OBSERVATION lines above).
UNKNOWN: Whether the monitor runs correctly against a live Sepolia RPC could not be established, because no network or application code was executed during this source-only review (source: src/monitor.mjs fetchBlocks; no live endpoint available).
NO-FINDINGS: Checked every brief-required behaviour (endpoint from env, flags, 12-block window adjustable, three alarm rules, JSON status lines, exit codes, README documentation) and found them present and consistent with the recorded step-1 checks.