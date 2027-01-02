# Sepolia head and RPC monitor

A read-only Node.js 22+ worker that checks the latest Ethereum block and measures RPC response latency. It requires no third-party packages.

## Configuration

Set environment variables before running `npm start`. The required endpoint comes from `process.env.RPC_URL`. Supply your Sepolia HTTP or HTTPS RPC endpoint through that variable. Prefer HTTPS for remote providers.

`config.example.json` documents every supported setting. It is never loaded automatically. The worker exits with a configuration error if the endpoint is missing or invalid.

| Environment variable | Default | Meaning |
| --- | --- | --- |
| RPC_URL | Required | Sepolia RPC endpoint |
| POLL_INTERVAL_MS | 15000 | Target interval between poll starts |
| MAX_BLOCK_AGE_SEC | 60 | Maximum healthy block age in seconds |
| MAX_RPC_LATENCY_MS | 2500 | Maximum healthy RPC latency in milliseconds |
| RPC_TIMEOUT_MS | 10000 | Deadline covering the request and response body |

Numeric settings accept positive decimal integers up to 2147483647. Keep the request timeout above the latency threshold to allow slow but successful responses to be classified separately.

Use your deployment environment's secret management facility to provide RPC_URL. Do not commit provider credentials.

## Running

Run `npm start` or `node src/monitor.mjs` after setting RPC_URL. No installation step is required.

The first check starts immediately. By default, checks start every 15 seconds. Requests never overlap. If a request exceeds the interval, the following check starts as soon as the previous check completes and the event loop permits.

The worker writes one JSON heartbeat to standard output for every completed check, including successful checks when the latest block is unchanged.

## Alarm cadence

One bad read produces an alarm status immediately. The worker repeats that status on every subsequent bad check, normally 15 seconds later. There is no additional cooldown or suppression period. A successful read resets the consecutive RPC error counter.

The heartbeat stream is the alarm interface. The worker does not send email, webhook messages or other external notifications.

## Heartbeat format

Example healthy heartbeat

    {"status":"ok","latestBlock":123,"blockAgeSec":8,"rpcLatencyMs":142,"checkedAt":"2027-01-02T12:00:00.000Z","consecutiveErrors":0}

Example failed RPC heartbeat

    {"status":"degraded","latestBlock":null,"blockAgeSec":null,"rpcLatencyMs":10001,"checkedAt":"2027-01-02T12:00:15.000Z","consecutiveErrors":1}

| Status | Condition |
| --- | --- |
| ok | A valid head has an age and latency within both thresholds. |
| degraded | A valid head arrives above the latency threshold, or a read fails. |
| stalled | A valid head has an age above the block age threshold. This takes precedence over slow latency. |

Threshold comparisons are strict. A block exactly 60 seconds old and a request taking exactly 2500 milliseconds remain healthy under the defaults.

`latestBlock` is the numeric block height. `blockAgeSec` uses the local clock and the block timestamp. `rpcLatencyMs` measures elapsed time through response decoding, rounded up to milliseconds. `checkedAt` is the UTC completion time.

`consecutiveErrors` counts consecutive failed reads, including network failures, timeouts, HTTP errors, JSON-RPC errors and unusable block data. A valid slow or stale response resets this counter because the RPC read succeeded. Failed reads use null block fields to avoid presenting an old observation as current.

## Interpreting silence and limitations

Repeated healthy snapshots indicate that the worker is running even when the chain has little transaction activity. Repeated degraded snapshots with increasing error counts indicate failed observations. A missing heartbeat requires an external supervisor or log consumer to detect it. With default settings, investigate a gap longer than 30 seconds, allowing additional margin for scheduling and log transport delays.

The worker observes one provider's latest head. It cannot independently establish a network-wide halt, distinguish a stale provider from a stalled chain, verify the configured network identity, detect reorganization or finality failures, measure transaction demand, or report its own process death. A badly synchronized local clock can distort age measurements. Configure a Sepolia endpoint and maintain accurate system time.

## Safety and shutdown

The only RPC method used is `eth_getBlockByNumber` with `latest` and transaction expansion disabled. The worker never holds a signing key, signs a message or submits a transaction. Endpoint values and raw provider errors are excluded from monitor output.

SIGINT and SIGTERM abort active requests and pending polling waits on platforms supporting those signals. Shutdown listeners are installed only by the CLI. Importing the module does not start polling.

## Offline tests

Run `node --test` or `npm test` with Node.js 22 or newer. Tests use Node built-ins, injected fetchers and ephemeral loopback HTTP servers. They require no paid RPC endpoint, external network access or writable project directory.

The suite covers missing configuration, threshold overrides, healthy boundaries, degraded latency, stale head precedence, two failed reads followed by recovery, incomplete response body deadlines, CLI heartbeat output and termination during both an active request and a pending interval.

The CLI tests require termination within two seconds. Windows can terminate a child directly when SIGTERM is requested, so the Windows checks establish timely exit while POSIX checks additionally require a clean exit code.
