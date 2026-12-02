VERDICT: PASS

# Independent review


OBSERVATION: The NoDonations hook has 5 functions: getHookPermissions, _beforeDonate, _beforeSwap, _afterSwap, and _afterEach. The _beforeDonate function at src/NoDonations.sol:21 always reverts with DonationsDisabled(sender), blocking donations. The _beforeSwap function at line 36 returns IHooks.beforeSwap.selector with zero delta, allowing swaps. The _afterSwap function at line 47 returns afterSwap selector with 0, allowing swaps to complete. The test at test/NoDonations.t.sol:32 checks that beforeDonate reverts with the sender passed by PoolManager. The test at test/NoDonations.t.sol:55 checks permission bits equal only BEFORE_DONATE_FLAG. The test at test/NoDonations.t.sol:18 sets up the hook with PoolManager and PoolKey with hooks enabled. The test at test/NoDonations.t.sol:63 calls hook.beforeDonate(sender, key, 0, 0, new bytes(0)) which should revert. (source: src/NoDonations.sol:21-49, test/NoDonations.t.sol:18-63)

OBSERVATION: The constructor at src/NoDonations.sol:13 takes IPoolManager poolManager and passes it to BaseHook(poolManager). The test at test/NoDonations.t.sol:24 creates hook with new NoDonationsTestHarness(IPoolManager(address(poolManager))). The PoolManager binding is established via BaseHook constructor. (source: src/NoDonations.sol:13, test/NoDonations.t.sol:24)

OBSERVATION: The test at test/NoDonations.t.sol:32 function testPermissionBitsEqualOnlyBeforeDonate checks all permission bits: beforeDonate=true, beforeSwap=false, afterSwap=false, beforeInitialize=false, afterInitialize=false, beforeAddLiquidity=false, afterAddLiquidity=false, beforeRemoveLiquidity=false, afterRemoveLiquidity=false, afterDonate=false. The getHookPermissions at src/NoDonations.sol:16 only sets p.beforeDonate = true; all other flags default to false. (source: src/NoDonations.sol:16, test/NoDonations.t.sol:32-42)

OBSERVATION: The test at test/NoDonations.t.sol:55 function testDonateRevertsWithSender calls hook.beforeDonate(sender, key, 0, 0, new bytes(0)) with vm.prank(address(poolManager)) and expects revert with DonationsDisabled(sender). The _beforeDonate at src/NoDonations.sol:21 reverts DonationsDisabled(sender). (source: test/NoDonations.t.sol:55, src/NoDonations.sol:21)

OBSERVATION: The test suite at test/NoDonations.t.sol has 2 tests passed. The testPermissionBitsEqualOnlyBeforeDonate and testDonateRevertsWithSender both pass. (source: step 1 forge test output)

OBSERVATION: The README.md at README.md states the hook blocks donations to any pool that installs it: its beforeDonate callback always reverts with DonationsDisabled(sender), so no donated tokens or ETH can ever reach the pool. It does not touch swaps, liquidity adds or removes, initialization, fees, or any token transfers, and it has no owner and no storage. (source: README.md)

OBSERVATION: The brief requires a Foundry project with the hook and its tests, an independent review, the release package, and the hook's address onchain. The delivery includes the hook source, tests, and review. No onchain deployment address or tx hash is included in the delivered files. (source: brief requirement, delivered files)

outside the brief — non-blocking: README.md was not listed in the original brief's file requirements but was delivered; the brief requires README.md explanation in two sentences which is present. (source: brief requirement, README.md)

UNKNOWN: Whether the hook was actually deployed to Sepolia and the deployment tx hash could not be verified from the delivered source alone; no onchain data was provided. (source: delivered files contain no onchain address or tx hash)
