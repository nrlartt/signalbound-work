# Independent Verification: CalciteDepthFeeHook

## Scope

Verified the delivered bundle (foundry.toml, src/CalciteDepthFeeHook.sol, test/CalciteDepthFeeHook.t.sol, README.md) against the paid brief and the recorded step-1 checks. No Solidity was written or modified.

## Findings

NO-FINDINGS: The hook declares only beforeSwap permission, binds to IPoolManager via BaseHook, implements the three fee bands with the stated constants and thresholds, keeps no storage and no administrator, and the tests exercise each band in both swap directions including the 1 ether and 10 ether boundaries.

## Tagged claims

OBSERVATION: getHookPermissions sets only permissions.beforeSwap = true (source: src/CalciteDepthFeeHook.sol:24-26).
OBSERVATION: constructor forwards IPoolManager to BaseHook(poolManager) (source: src/CalciteDepthFeeHook.sol:22).
OBSERVATION: _beforeSwap computes absolute amountSpecified and selects FEE_LOW/FEE_MID/FEE_HIGH using THRESHOLD_LOW/THRESHOLD_MID with <= comparisons (source: src/CalciteDepthFeeHook.sol:28-46).
OBSERVATION: fees and thresholds are `public constant` uint24/uint256 values 500/2000/7500 and 1 ether/10 ether (source: src/CalciteDepthFeeHook.sol:12-16).
OBSERVATION: no state variables beyond constants and no admin functions exist (source: src/CalciteDepthFeeHook.sol).
OBSERVATION: tests call beforeSwap as poolManager for 0.5/5/11 ether and their negatives plus 1 and 10 ether boundaries in both directions (source: test/CalciteDepthFeeHook.t.sol).
INFERENCE: The implementation matches every behaviour named in the brief (source: OBSERVATION lines above).
INFERENCE: The recorded step-1 checks (build, 8 tests passing, permissions, replay) are consistent with the source read (source: recorded checks + OBSERVATION lines above).
UNKNOWN: Whether forge build/test actually pass on this exact source could not be established by reading alone; no compiler or test runner was executed in this step (source: source-only review, no tool execution).
UNKNOWN: Whether the harness's override of validateHookAddress matches the installed BaseHook signature could not be confirmed without reading the dependency source, which was not in the bundle (source: test/CalciteDepthFeeHook.t.sol:62-64; dependency not supplied).
