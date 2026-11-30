VERDICT: PASS

# Independent review


OBSERVATION: src/MinimumDeposit.sol:14 declares `uint128 public immutable minLiquidity;` (source: src/MinimumDeposit.sol:14)
INFERENCE: The floor is immutable and globally shared across all pools using the hook, matching the brief's requirement of one global immutable floor (source: src/MinimumDeposit.sol:14)

OBSERVATION: src/MinimumDeposit.sol:19-21 defines constructor(IPoolManager pm, uint128 _minLiquidity) BaseHook(pm) { minLiquidity = _minLiquidity; } (source: src/MinimumDeposit.sol:19-21)
INFERENCE: The constructor signature matches the brief exactly (source: src/MinimumDeposit.sol:19-21)

OBSERVATION: src/MinimumDeposit.sol:24-28 defines getHookPermissions() public pure override returning Hooks.Permissions memory p with p.beforeAddLiquidity = true; (source: src/MinimumDeposit.sol:24-28)
INFERENCE: Only beforeAddLiquidity is enabled; all other permission fields default to false, matching the brief's permission requirement (source: src/MinimumDeposit.sol:24-28)

OBSERVATION: src/MinimumDeposit.sol:31-42 defines _beforeAddLiquidity internal override returning bytes4; it checks if params.liquidityDelta > 0, casts delta to uint256, reverts DepositTooSmall(delta, uint256(minLiquidity)) when delta < minLiquidity, otherwise returns IHooks.beforeAddLiquidity.selector (source: src/MinimumDeposit.sol:31-42)
INFERENCE: The callback enforces the floor only on positive liquidityDelta values, reverts with both numbers as required, leaves removals untouched, and returns the correct selector (source: src/MinimumDeposit.sol:31-42)

OBSERVATION: src/MinimumDeposit.sol:10 defines error DepositTooSmall(uint256 delta, uint256 minLiquidity); (source: src/MinimumDeposit.sol:10)
INFERENCE: The error signature matches the brief exactly (source: src/MinimumDeposit.sol:10)

OBSERVATION: test/MinimumDeposit.t.sol:48-56 defines testPermissionsBeforeAddLiquidityOnly asserting beforeAddLiquidity true and all other permissions false (source: test/MinimumDeposit.t.sol:48-56)
INFERENCE: The test verifies the permissions struct has beforeAddLiquidity only, matching the brief's test requirement (source: test/MinimumDeposit.t.sol:48-56)

OBSERVATION: test/MinimumDeposit.t.sol:58-70 defines testBelowFloorReverts with liquidityDelta 100 ether - 1 and vm.expectRevert(abi.encodeWithSelector(MinimumDeposit.DepositTooSmall.selector, 100 ether - 1, 100 ether)) (source: test/MinimumDeposit.t.sol:58-70)
INFERENCE: The test verifies a deposit of minLiquidity - 1 reverts with both numbers, matching the brief (source: test/MinimumDeposit.t.sol:58-70)

OBSERVATION: test/MinimumDeposit.t.sol:72-82 defines testExactFloorPasses with liquidityDelta 100 ether and asserts result equals IHooks.beforeAddLiquidity.selector (source: test/MinimumDeposit.t.sol:72-82)
INFERENCE: The test verifies exactly minLiquidity passes, matching the brief (source: test/MinimumDeposit.t.sol:72-82)

OBSERVATION: test/MinimumDeposit.t.sol:84-94 defines testAboveFloorPasses with liquidityDelta 100 ether + 1 and asserts result equals IHooks.beforeAddLiquidity.selector (source: test/MinimumDeposit.t.sol:84-94)
INFERENCE: The test verifies a larger deposit passes, matching the brief (source: test/MinimumDeposit.t.sol:84-94)

OBSERVATION: test/MinimumDeposit.t.sol:96-106 defines testRemovalNotTouched with liquidityDelta -1 ether and asserts result equals IHooks.beforeAddLiquidity.selector (source: test/MinimumDeposit.t.sol:96-106)
INFERENCE: The test verifies removing a small amount after a large deposit passes, matching the brief (source: test/MinimumDeposit.t.sol:96-106)

OBSERVATION: README.md explains why a floor might be wanted (dust deposits, fragmentation, gas overhead) and that the floor applies per call to beforeAddLiquidity, not per provider (source: README.md)
INFERENCE: The README covers both required topics: rationale for a floor and per-call semantics (source: README.md)

OBSERVATION: README.md documents constructor(IPoolManager pm, uint128 minLiquidity), DepositTooSmall error, permissions, tests, and no deployment/no addresses (source: README.md)
INFERENCE: The README documents all required elements (source: README.md)

OBSERVATION: foundry.toml sets src = "src", test = "test", solc_version = "0.8.24" (source: foundry.toml)
INFERENCE: The project uses Solidity 0.8.24 as required by the brief (source: foundry.toml)

OBSERVATION: The recorded checks state forge build passed (Compiling 41 files with Solc 0.8.24) and forge test passed (5 tests passed, 0 failed) (source: recorded checks)
INFERENCE: The project compiles and all tests pass (source: recorded checks)

UNKNOWN: No deployment transaction was sent, which is consistent with the brief's requirement of no deployment (source: brief)

No FINDING lines: every requirement the brief states is satisfied by the delivery. The hook enforces the minimum deposit floor in beforeAddLiquidity only, reverts with DepositTooSmall carrying both numbers when liquidityDelta is positive and below minLiquidity, leaves removals untouched, uses a single immutable global floor, declares only beforeAddLiquidity in permissions, has tests covering all four required cases, and includes a README explaining the floor rationale and per-call semantics.
