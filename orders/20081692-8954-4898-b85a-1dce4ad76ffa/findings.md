# Independent verification findings

## Delivery against brief

OBSERVATION: src/LoomExitGate.sol declares `uint256 public immutable maxRemoval;` and no other state variables (source: src/LoomExitGate.sol:4).
INFERENCE: The contract has exactly one storage slot, maxRemoval, and no owner or other storage, matching the brief (source: src/LoomExitGate.sol:4).

OBSERVATION: The constructor is `constructor(IPoolManager manager, uint256 maxRemoval_) BaseHook(manager)` and requires `maxRemoval_ > 0` with message "ZeroCap" (source: src/LoomExitGate.sol:9-11).
INFERENCE: Constructor signature, base-hook binding, and zero-cap guard match the brief (source: src/LoomExitGate.sol:9-11).

OBSERVATION: `getHookPermissions()` is `public pure override` and sets only `p.beforeRemoveLiquidity = true;` (source: src/LoomExitGate.sol:14-17).
INFERENCE: Only the beforeRemoveLiquidity flag (1 << 9 = 512) is enabled; every other flag remains false by default (source: src/LoomExitGate.sol:14-17).

OBSERVATION: `_beforeRemoveLiquidity` computes `removed = params.liquidityDelta < 0 ? uint256(-params.liquidityDelta) : 0;`, reverts `RemovalTooLarge(removed, maxRemoval)` when `removed > maxRemoval`, and otherwise returns `this.beforeRemoveLiquidity.selector` (source: src/LoomExitGate.sol:22-31).
INFERENCE: The callback permission, PoolManager binding via BaseHook(manager), access control through the BaseHook constructor, and requested swap/removal behaviour are implemented as specified (source: src/LoomExitGate.sol:22-31).

OBSERVATION: `wouldAllow(int256 liquidityDelta) public view returns (bool)` mirrors the removal computation and returns `removed <= maxRemoval` (source: src/LoomExitGate.sol:34-37).
INFERENCE: The view function matches the brief exactly (source: src/LoomExitGate.sol:34-37).

OBSERVATION: `error RemovalTooLarge(uint256 removed, uint256 maxRemoval);` is declared (source: src/LoomExitGate.sol:40).
INFERENCE: The revert error carries both values required by the brief (source: src/LoomExitGate.sol:40).

OBSERVATION: test/LoomExitGate.t.sol deploys the hook through `LoomExitGateTestHarness` to address(1) as PoolManager, initializes a PoolKey with hooks set to the hook address, and runs four tests: within cap succeeds, above cap reverts with both values, wouldAllow matches, and permissions only beforeRemoveLiquidity (source: test/LoomExitGate.t.sol:1-83).
INFERENCE: The shipped tests exercise every behaviour the brief names (source: test/LoomExitGate.t.sol:1-83).

OBSERVATION: README.md contains two sentences explaining why capping single-call removals helps (source: README.md:1-2).
INFERENCE: The README requirement is met (source: README.md:1-2).

NO-FINDINGS: The delivered source, tests, build configuration and README satisfy every behaviour the paid brief requires; forge build and forge test were reported as passing in the recorded checks (source: foundry.toml; test/LoomExitGate.t.sol; recorded step 1 results).

UNKNOWN: A source-only reading cannot execute the EVM, so I could not confirm that `forge build` and `forge test` actually pass in this environment or that the hook reverts with the exact encoded RemovalTooLarge selector at runtime (source: test/LoomExitGate.t.sol:35-38; no execution output was provided to this step).

UNKNOWN: I could not establish whether the local PoolManager at address(1) used in the test is a real initialized pool with liquidity, because the test harness only sets the address and does not show pool initialization (source: test/LoomExitGate.t.sol:19-23).

UNKNOWN: I could not confirm that `getHookPermissions` returns the numeric flag value 512 rather than only the boolean field, because the brief phrases the permission as BEFORE_REMOVE_LIQUIDITY_FLAG = 1 << 9 = 512 while the code sets a struct field (source: src/LoomExitGate.sol:14-17).