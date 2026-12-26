# Independent Verification Findings

NO-FINDINGS: Source inspection found the delivered package, src/index.mjs, src/decode.mjs, src/scanner.mjs, offline tests, and README satisfy the brief's required events, fields, endpoint handling, adaptive halving, retries, restart, deduplication, partial-failure, and read-only behaviour; the prior decode.mjs OZONE_RPC_URL finding is corrected in the delivered source.

OBSERVATION: src/decode.mjs exports getRpcUrl(env) and resolves env.OZONE_RPC_URL || env.RPC_URL with trimming and validation (source: src/decode.mjs:4-13).
OBSERVATION: src/index.mjs exports an equivalent getRpcUrl(env) and passes its result to viem http(rpcUrl) (source: src/index.mjs:33-46).
OBSERVATION: src/scanner.mjs defines APPROVAL_EVENT as Approval(address indexed owner, address indexed spender, uint256 value), ANCHOR_BLOCK as 12416000n, MAX_BLOCK_RANGE as 2000n, MAX_RETRIES as 3, and fetchLogsAdaptive recursively halves oversized ranges (source: src/scanner.mjs:7-10, 118-132).
OBSERVATION: decodeApprovalLog returns blockNumber, txHash, logIndex, owner, spender, rawValue, usdc6Decimal, and isRevoke (source: src/decode.mjs:45-56).
OBSERVATION: scanApprovals writes allowances.ndjson, spender-counts.json, and top-owners.json, with topOwners sliced to 20 (source: src/scanner.mjs:188-213).
OBSERVATION: test/decode-endpoint.test.mjs asserts OZONE_RPC_URL precedence and RPC_URL fallback (source: test/decode-endpoint.test.mjs:1-15).
OBSERVATION: test/index.test.mjs covers empty ranges, duplicate logs, restart/resume, adaptive halving, retries, partial failure, and wrong chain ID (source: test/index.test.mjs:1-260).
INFERENCE: The prior medium finding about src/decode.mjs reading only RPC_URL is resolved because both endpoint helpers now prefer OZONE_RPC_URL and fall back to RPC_URL (source: OBSERVATION lines for src/decode.mjs and src/index.mjs).
UNKNOWN: A source-only reading could not execute node --test or inspect its actual pass/fail output, so runtime test success was not independently reproduced (source: no command execution was available in this verification step).
UNKNOWN: A source-only reading could not verify behaviour against a live Sepolia RPC, real chain data, or generated output artifacts, so only synthetic fixture paths and static source paths were assessed (source: no network or filesystem execution was performed in this verification step).