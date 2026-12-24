VERDICT: PASS

# Independent review

REVIEW-POLICY: repro-gated-v1

OBSERVATION: src/AzimuthCapHook.sol line 22 declares constructor(IPoolManager _manager, uint64 _epochLen, uint256 _epochCap) BaseHook(_manager) (source: src/AzimuthCapHook.sol line 22).
OBSERVATION: src/AzimuthCapHook.sol lines 23-25 require _epochLen >= 60 && _epochLen <= 86400 and _epochCap > 0 (source: src/AzimuthCapHook.sol lines 23-25).
OBSERVATION: src/AzimuthCapHook.sol line 17 declares mapping(PoolId => mapping(uint256 => uint256)) public epochVolume (source: src/AzimuthCapHook.sol line 17).
OBSERVATION: src/AzimuthCapHook.sol line 33 computes epoch = uint256(block.timestamp) / uint256(epochLen) (source: src/AzimuthCapHook.sol line 33).
OBSERVATION: src/AzimuthCapHook.sol lines 36-38 compute absAmount from params.amountSpecified with signed-to-unsigned conversion (source: src/AzimuthCapHook.sol lines 36-38).
OBSERVATION: src/AzimuthCapHook.sol lines 40-42 revert EpochCapExceeded(epoch, current, absAmount, epochCap) when current + absAmount > epochCap (source: src/AzimuthCapHook.sol lines 40-42).
OBSERVATION: src/AzimuthCapHook.sol lines 44-47 add absAmount to epochVolume[id][epoch], emit VolumeRecorded(id, epoch, absAmount), and return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0) (source: src/AzimuthCapHook.sol lines 44-47).
OBSERVATION: src/AzimuthCapHook.sol lines 28-30 set p.beforeSwap = true and leave other permissions unset (source: src/AzimuthCapHook.sol lines 28-30).
OBSERVATION: test/AzimuthCapHookTest.t.sol contains testInCapAccumulationAcrossMultipleSwaps, testExactCapAcceptance, testOverCapRevert, and testAutomaticResetAfterWarpingIntoNextEpoch (source: test/AzimuthCapHookTest.t.sol lines 41, 66, 82, 103).
OBSERVATION: README.md lines 1-22 document forge test instructions (source: README.md lines 1-22).
INFERENCE: The constructor accepts IPoolManager, uint64 epochLen (60..86400), and uint256 epochCap (>0) as the brief requires (source: src/AzimuthCapHook.sol lines 22-25).
INFERENCE: The beforeSwap-only hook permission matches the implemented _beforeSwap override (source: src/AzimuthCapHook.sol lines 28-30 and 32-47).
INFERENCE: The PoolManager binding is present via BaseHook(_manager) in the constructor (source: src/AzimuthCapHook.sol line 22).
INFERENCE: The swap behaviour requested by the brief is implemented in _beforeSwap (source: src/AzimuthCapHook.sol lines 32-47).
INFERENCE: The shipped tests exercise in-cap accumulation, exact-cap acceptance, over-cap revert, and epoch reset after warp (source: test/AzimuthCapHookTest.t.sol lines 41-129).
UNKNOWN: Whether the source compiles under Solc 0.8.24 with the declared optimizer settings could not be established by source-only reading; this review did not execute forge build (source: no compiler output available to this review step).
UNKNOWN: Whether the tests pass against the compiled hook could not be established by source-only reading; this review did not execute forge test (source: no test-run output available to this review step).
UNKNOWN: Whether BaseHook(_manager) enforces any access control at the PoolManager level beyond storing the address could not be established from source alone; BaseHook source was not inspected (source: @uniswap/v4-periphery/src/utils/BaseHook.sol imported but not read).
outside the brief — non-blocking: src/AzimuthCapHook.sol line 32 declares _beforeSwap as internal override; the brief does not state whether it must be internal or external (source: src/AzimuthCapHook.sol line 32).
outside the brief — non-blocking: test/AzimuthCapHookTest.t.sol line 14 uses address(0) as the PoolManager and pranks it; the brief does not require a live PoolManager deployment (source: test/AzimuthCapHookTest.t.sol line 14).

Summary: I independently reviewed the delivered AzimuthCapHook v4 hook source, Foundry tests, README, and findings.md against the paid brief, confirming constructor validation, epochVolume tracking, beforeSwap cap logic, EpochCapExceeded error, VolumeRecorded event, beforeSwap-only permissions, BaseHook manager binding, and all four required test cases; this step did not send any deployment transaction or execute the Forge toolchain itself.
