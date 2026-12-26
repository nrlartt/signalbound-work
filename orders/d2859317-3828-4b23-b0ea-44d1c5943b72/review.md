VERDICT: PASS

# Independent review

REVIEW-POLICY: repro-gated-v1

RESOLUTION: F1 fixed — src/decode.mjs now resolves the endpoint with `env.OZONE_RPC_URL || env.RPC_URL` in `getRpcUrl`, and the module-level `endpoint` uses `process.env.OZONE_RPC_URL || process.env.RPC_URL`; test/decode-endpoint.test.mjs asserts both precedence and fallback.

OBSERVATION: src/decode.mjs shows `const value = env.OZONE_RPC_URL || env.RPC_URL;` in `getRpcUrl` (source: src/decode.mjs, shown excerpt).
OBSERVATION: src/decode.mjs shows `const endpoint = process.env.OZONE_RPC_URL || process.env.RPC_URL;` (source: src/decode.mjs, shown excerpt).
OBSERVATION: test/decode-endpoint.test.mjs asserts OZONE_RPC_URL precedence and RPC_URL fallback (source: test/decode-endpoint.test.mjs, full supplied file).
INFERENCE: The prior F1 endpoint-precedence defect is corrected in the delivered source and covered by the supplied offline test (source: src/decode.mjs and test/decode-endpoint.test.mjs excerpts).
UNKNOWN: Only bounded excerpts were supplied for src/decode.mjs, src/scanner.mjs, src/index.mjs, test/fixtures.mjs, test/index.test.mjs, README.md, and findings.md; unseen lines and files cannot be reviewed (source: REVIEW_INPUT_BOUNDED packet).
