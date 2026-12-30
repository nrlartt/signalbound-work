# Independent verification of delivered monitor

OBSERVATION: src/monitor.mjs exports POLL_INTERVAL_MS = 120000 and uses it as the default pollIntervalMs (source: src/monitor.mjs:4, loadConfig).
OBSERVATION: src/monitor.mjs pollOnce issues fetch POSTs with rpcBody('eth_getBlockByNumber', ['latest', false]) and rpcBody('eth_getCode', [contractAddress, 'latest']) (source: src/monitor.mjs pollOnce).
OBSERVATION: main() reads endpoint solely from process.env.MONITOR_ENDPOINT and exits if missing (source: src/monitor.mjs main).
OBSERVATION: loadConfig reads contractAddress, failureThreshold, staleThreshold, requestTimeoutMs, pollIntervalMs from JSON with positive-integer validation and defaults (source: src/monitor.mjs loadConfig).
OBSERVATION: processPoll increments consecutiveFailures on !result.ok and emits an alert once at >= failureThreshold, resetting on success with a recovery line (source: src/monitor.mjs processPoll).
OBSERVATION: processPoll tracks consecutiveStale on equal block numbers and emits a stale-block alert once at >= staleThreshold, with recovery on a new block (source: src/monitor.mjs processPoll).
OBSERVATION: README.md states cadence 120 seconds and both alert thresholds of 3 consecutive polls (source: README.md Cadence and alert thresholds).
OBSERVATION: test/monitor.test.mjs contains cases for RPC failure alert/recovery and stale-block alert/recovery plus pollOnce and loadConfig (source: test/monitor.test.mjs).
OBSERVATION: config.example.json contains 6 settings including endpoint placeholder, contractAddress, failureThreshold, staleThreshold, pollIntervalMs, requestTimeoutMs (source: config.example.json).
INFERENCE: The delivery satisfies every behaviour named in the paid brief (source: OBSERVATION lines above).
UNKNOWN: A source-only reading could not execute the monitor or its tests against a live or loopback RPC, so runtime timing, abort/timeout behaviour under real network conditions, and actual test pass/fail status could not be established (source: no execution performed; only static inspection of src/monitor.mjs and test/monitor.test.mjs).
NO-FINDINGS: All brief-required behaviours are present in the delivered source and the recorded checks are consistent with the delivery; nothing the brief requires is broken.