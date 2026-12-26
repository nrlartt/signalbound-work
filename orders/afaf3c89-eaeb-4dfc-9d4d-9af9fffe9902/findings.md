# Independent verification of delivered monitor

## Scope

Verified the delivered bundle (package.json, src/monitor.mjs, config.example.json, README.md) against the paid brief for the Sepolia block-telemetry observer: required files, configuration entries, cadence and alarm threshold, env/config sourcing of endpoint, the three named fault checks, JSON-line output and exit codes, and README documentation.

## Findings

NO-FINDINGS: checked every behaviour the brief names (ARCTIC_SEPOLIA_RPC from process.env with no inlined endpoint; --check-once and --replay-json; 14-block rolling window overridable via --depth; timestamp gap > 25s; baseFeePerGas past --max-fee-gwei default 32 gwei; 3+ consecutive sparse blocks under 4 tx; one JSON line per cycle with level/faults/stats; exit 0 nominal / 2 alert under --check-once; README documents CLI, env, replay, thresholds) and found each present in src/monitor.mjs and config.example.json.

## Observations (not findings; brief did not require them)

OBSERVATION: package.json declares name "sepolia-block-telemetry-monitor", type "module", engines node >=22, and start script "node src/monitor.mjs" (source: package.json:1-12).
OBSERVATION: config.example.json documents six settings matching the env vars read in src/monitor.mjs (source: config.example.json:1-8; src/monitor.mjs:8-12).
OBSERVATION: README.md is 4262 characters and documents CLI options, ARCTIC_SEPOLIA_RPC, fixture replay, fault thresholds, cadence, and exit codes (source: README.md).
OBSERVATION: evaluateWindow reverses the window when the first block number exceeds the last, so replay fixtures in either order are handled (source: src/monitor.mjs evaluateWindow).
OBSERVATION: read errors under --check-once yield exit code 0 because the consecutive-bad-read counter cannot reach the alarm threshold of 3 in a single cycle (source: src/monitor.mjs main --check-once branch).

## Inferences

INFERENCE: the delivery satisfies the recorded step-1 checks (file names, package name, README size, env usage, cadence statement, syntax, and 3-consecutive-failed-reads alarm) because the corresponding code and documentation are present (source: OBSERVATION lines above).
INFERENCE: no brief-required behaviour is broken, so no FINDING lines are emitted (source: NO-FINDINGS line above).

## Unknowns (source-only reading could not execute)

UNKNOWN: whether the monitor runs successfully under Node 22+ and produces the documented JSON lines and exit codes at runtime, because no application code was executed in this verification (source: src/monitor.mjs; only static reading performed).
UNKNOWN: whether --replay-json fixtures parse and evaluate as claimed, because no fixture files were available to execute against (source: src/monitor.mjs loadReplayBlocks and evaluateWindow; no fixture input provided).
UNKNOWN: whether the live RPC path (ARCTIC_SEPOLIA_RPC) returns well-formed block objects and the fetch/timeout logic behaves correctly, because no network endpoint was contacted (source: src/monitor.mjs fetchBlock/fetchRecentBlocks; environment-only check).
UNKNOWN: whether the consecutive-bad-read alarm policy triggers exactly at 3 failed reads in a running process, because the long-running loop and timers were not executed (source: src/monitor.mjs main loop and decideAlarmState).
