# Independent verification findings

## Summary

I read the delivered bundle (src/PeakFee.sol, test/PeakFee.t.sol, README.md, foundry.toml) and checked it against the paid brief. The hook declares only beforeSwap, reverts NotDynamic for non-dynamic pool keys, returns peak and off-peak fees combined with OVERRIDE_FEE_FLAG, exposes feeAt returning the plain fee, binds PoolManager through BaseHook, and the shipped tests exercise peak morning/afternoon fees, off-peak fees, both hour boundaries, static-fee rejection, feeAt consistency and beforeSwap-only permissions. A source-only reading cannot execute the build, run the tests or confirm on-chain PoolManager behaviour, so runtime results remain unverified by this step.

## Findings

NO-FINDINGS: no requirement from the paid brief is broken by the delivered source; permissions, dynamic-fee check, peak/off-peak override fees, feeAt, PoolManager binding and the named test cases are all present.

## Tagged claims

OBSERVATION: src/PeakFee.sol line 40 declares p.beforeSwap = true and sets no other permission fields (source: src/PeakFee.sol lines 38-44).
INFERENCE: the hook declares beforeSwap-only permissions as the brief requires (source: src/PeakFee.sol lines 38-44).
OBSERVATION: src/PeakFee.sol line 61 reverts NotDynamic when key.fee != LPFeeLibrary.DYNAMIC_FEE_FLAG (source: src/PeakFee.sol lines 59-62).
INFERENCE: non-dynamic pools are refused as required (source: src/PeakFee.sol lines 59-62).
OBSERVATION: src/PeakFee.sol lines 64-76 compute hour = (block.timestamp % 86400) / 3600, select 5000 for hours 7-9 and 16-18, otherwise 500, and return fee | LPFeeLibrary.OVERRIDE_FEE_FLAG with IHooks.beforeSwap.selector and BeforeSwapDeltaLibrary.ZERO_DELTA (source: src/PeakFee.sol lines 64-76).
INFERENCE: peak windows 07:00-09:59 and 16:00-18:59 return 5000 with the override flag, all other hours return 500 with the override flag, matching the brief (source: src/PeakFee.sol lines 64-76, 87-91).
OBSERVATION: src/PeakFee.sol lines 80-86 define feeAt returning _feeForHour(hour) without OVERRIDE_FEE_FLAG (source: src/PeakFee.sol lines 80-86).
INFERENCE: feeAt returns the plain fee without the flag as required (source: src/PeakFee.sol lines 80-86).
OBSERVATION: src/PeakFee.sol line 28 defines constructor(IPoolManager pm) BaseHook(pm) {} (source: src/PeakFee.sol line 28).
INFERENCE: PoolManager binding and access control via BaseHook are present as required (source: src/PeakFee.sol line 28).
OBSERVATION: test/PeakFee.t.sol contains testPeakFeeMorning, testPeakFeeAfternoon, testOffPeakFee, testBoundary0659And0700, testBoundary1859And1900, testStaticFeePoolReverted, testFeeAtMatchesSwap and testPermissionsBeforeSwapOnly (source: test/PeakFee.t.sol lines 43-139).
INFERENCE: the shipped tests exercise every behaviour the brief names (source: test/PeakFee.t.sol lines 43-139).
OBSERVATION: README.md explains the dynamic-fee requirement, the override flag, peak windows and fees (source: README.md sections Dynamic-fee requirement, Override flag and Fees).
INFERENCE: the README covers the brief's documentation requirements (source: README.md).
UNKNOWN: I did not run forge build or forge test; this source-only reading cannot establish compilation success, test execution, revert message matching or on-chain PoolManager interaction (source: foundry.toml, src/PeakFee.sol, test/PeakFee.t.sol; no execution was performed in this step).
UNKNOWN: I cannot confirm whether the recorded step-1 checks (forge build, forge test, hook permissions) actually match this delivered source, because I did not re-run them and the records do not identify file hashes (source: recorded checks from completed steps).
UNKNOWN: whether the PoolManager address used in tests (0x1234) is authorised to call beforeSwap on a real pool cannot be established from source alone (source: test/PeakFee.t.sol line 35).

## Acceptance against the paid brief

- beforeSwap only, all other flags false, no return-delta flag: present (src/PeakFee.sol lines 38-44).
- Dynamic-fee flag required; NotDynamic otherwise: present (src/PeakFee.sol lines 59-62).
- constructor(IPoolManager pm): present (src/PeakFee.sol line 28).
- Hour computation and peak/off-peak override fees with OVERRIDE_FEE_FLAG: present (src/PeakFee.sol lines 64-76, 87-91).
- feeAt returns plain fee: present (src/PeakFee.sol lines 80-86).
- Tests for 08:30 peak, 12:00 off-peak, 06:59/07:00, 18:59/19:00, static-fee refusal, feeAt match, permissions: present (test/PeakFee.t.sol lines 43-139).
- README explains dynamic-fee need and override flag: present (README.md).

This step did not deploy anything, send any transaction, or execute the build or tests; it only verified the delivered source against the brief.