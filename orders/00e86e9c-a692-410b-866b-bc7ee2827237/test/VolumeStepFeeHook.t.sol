// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {VolumeStepFeeHook} from "../src/VolumeStepFeeHook.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {ImmutableState} from "@uniswap/v4-periphery/src/base/ImmutableState.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract VolumeStepFeeHookHarness is VolumeStepFeeHook {
    constructor(IPoolManager manager) VolumeStepFeeHook(manager) {}

    function validateHookAddress(BaseHook) internal pure override {}
}

contract VolumeStepFeeHookTest is Test {
    using BeforeSwapDeltaLibrary for BeforeSwapDelta;

    VolumeStepFeeHookHarness internal hook;
    IPoolManager internal manager;
    PoolKey internal key;
    address internal trader;
    address internal outsider;

    uint24 internal constant DYNAMIC_FLAG = 0x800000;
    uint24 internal constant OVERRIDE_FLAG = 0x400000;
    uint24 internal constant FEE_CEILING = 10000;
    uint160 internal constant SQRT_PRICE_X96 = 1 << 96;

    event TierFeeApplied(
        PoolId indexed poolId,
        address indexed sender,
        uint256 amount,
        uint24 fee
    );

    function setUp() public {
        manager = IPoolManager(makeAddr("poolManager"));
        trader = makeAddr("trader");
        outsider = makeAddr("outsider");
        hook = new VolumeStepFeeHookHarness(manager);

        key = PoolKey({
            currency0: Currency.wrap(address(0x1000)),
            currency1: Currency.wrap(address(0x2000)),
            fee: DYNAMIC_FLAG,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function testPoolManagerBinding() public view {
        assertEq(address(hook.poolManager()), address(manager));
    }

    function testOnlyRequiredHookPermissionsEnabled() public view {
        Hooks.Permissions memory permissions = hook.getHookPermissions();
        assertTrue(permissions.beforeInitialize);
        assertTrue(permissions.beforeSwap);
        assertFalse(permissions.afterInitialize);
        assertFalse(permissions.beforeAddLiquidity);
        assertFalse(permissions.afterAddLiquidity);
        assertFalse(permissions.beforeRemoveLiquidity);
        assertFalse(permissions.afterRemoveLiquidity);
        assertFalse(permissions.afterSwap);
        assertFalse(permissions.beforeDonate);
        assertFalse(permissions.afterDonate);
        assertFalse(permissions.beforeSwapReturnDelta);
        assertFalse(permissions.afterSwapReturnDelta);
        assertFalse(permissions.afterAddLiquidityReturnDelta);
        assertFalse(permissions.afterRemoveLiquidityReturnDelta);
    }

    function testFeeScheduleAndFlags() public view {
        assertEq(uint256(hook.DYNAMIC_FEE_FLAG()), uint256(DYNAMIC_FLAG));
        assertEq(uint256(hook.OVERRIDE_FEE_FLAG()), uint256(OVERRIDE_FLAG));
        assertEq(hook.SMALL_SWAP_LIMIT(), 1e18);
        assertEq(hook.MEDIUM_SWAP_LIMIT(), 10e18);
        assertEq(uint256(hook.SMALL_SWAP_FEE()), 1500);
        assertEq(uint256(hook.MEDIUM_SWAP_FEE()), 3000);
        assertEq(uint256(hook.LARGE_SWAP_FEE()), 6000);
        assertEq(uint256(hook.MAX_FEE()), 10000);
    }

    function testBeforeInitializeAcceptsDynamicFee() public {
        vm.prank(address(manager));
        bytes4 result = hook.beforeInitialize(trader, key, SQRT_PRICE_X96);
        assertTrue(result == IHooks.beforeInitialize.selector);
    }

    function testBeforeInitializeAcceptsDynamicNativeCurrencyPool() public {
        PoolKey memory nativeKey = key;
        nativeKey.currency0 = Currency.wrap(address(0));
        vm.prank(address(manager));
        bytes4 result = hook.beforeInitialize(trader, nativeKey, SQRT_PRICE_X96);
        assertTrue(result == IHooks.beforeInitialize.selector);
    }

    function testRevertBeforeInitializeStaticFee() public {
        _expectInvalidInitialization(3000);
    }

    function testRevertBeforeInitializeZeroFee() public {
        _expectInvalidInitialization(0);
    }

    function testRevertBeforeInitializeOverrideFlagOnly() public {
        _expectInvalidInitialization(OVERRIDE_FLAG);
    }

    function testRevertBeforeInitializeDynamicFlagWithFeeBits() public {
        _expectInvalidInitialization(DYNAMIC_FLAG | uint24(1500));
    }

    function testRevertBeforeInitializeCombinedFlags() public {
        _expectInvalidInitialization(DYNAMIC_FLAG | OVERRIDE_FLAG);
    }

    function testFuzzRevertBeforeInitializeNoncanonicalFee(uint24 poolFee) public {
        vm.assume(poolFee != DYNAMIC_FLAG);
        _expectInvalidInitialization(poolFee);
    }

    function testRevertBeforeInitializeUnauthorizedCaller() public {
        vm.prank(outsider);
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeInitialize(trader, key, SQRT_PRICE_X96);
    }

    function testRevertUnauthorizedInitializationBeforeFeeValidation() public {
        PoolKey memory staticKey = key;
        staticKey.fee = 3000;
        vm.prank(outsider);
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeInitialize(trader, staticKey, SQRT_PRICE_X96);
    }

    function testRevertBeforeSwapUnauthorizedCaller() public {
        IPoolManager.SwapParams memory params = _swapParams(-1e18, true);
        vm.prank(outsider);
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeSwap(trader, key, params, new bytes(0));
    }

    function testRevertTraderCannotCallBeforeSwapDirectly() public {
        IPoolManager.SwapParams memory params = _swapParams(11e18, false);
        vm.prank(trader);
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeSwap(trader, key, params, new bytes(0));
    }

    function testRevertSpoofedManagerSenderCannotAuthorizeSwap() public {
        IPoolManager.SwapParams memory params = _swapParams(-5e18, true);
        vm.prank(outsider);
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeSwap(address(manager), key, params, new bytes(0));
    }

    function testFuzzRevertUnauthorizedCallbacks(address caller) public {
        vm.assume(caller != address(manager));
        IPoolManager.SwapParams memory params = _swapParams(1e18, false);
        vm.startPrank(caller);
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeInitialize(trader, key, SQRT_PRICE_X96);
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeSwap(trader, key, params, new bytes(0));
        vm.stopPrank();
    }

    function testFeeForAmountBoundaries() public view {
        assertEq(uint256(hook.feeForAmount(0)), 1500);
        assertEq(uint256(hook.feeForAmount(1)), 1500);
        assertEq(uint256(hook.feeForAmount(1e18 - 1)), 1500);
        assertEq(uint256(hook.feeForAmount(1e18)), 1500);
        assertEq(uint256(hook.feeForAmount(1e18 + 1)), 3000);
        assertEq(uint256(hook.feeForAmount(10e18 - 1)), 3000);
        assertEq(uint256(hook.feeForAmount(10e18)), 3000);
        assertEq(uint256(hook.feeForAmount(10e18 + 1)), 6000);
        assertEq(uint256(hook.feeForAmount(type(uint256).max)), 6000);
    }

    function testExactInputSmallTier() public {
        _assertSwap(-1, true, 1, 1500);
        _assertSwap(-5e17, false, 5e17, 1500);
        _assertSwap(-(1e18 - 1), true, 1e18 - 1, 1500);
        _assertSwap(-1e18, false, 1e18, 1500);
    }

    function testExactOutputSmallTier() public {
        _assertSwap(1, false, 1, 1500);
        _assertSwap(5e17, true, 5e17, 1500);
        _assertSwap(1e18 - 1, false, 1e18 - 1, 1500);
        _assertSwap(1e18, true, 1e18, 1500);
    }

    function testExactInputMediumTier() public {
        _assertSwap(-(1e18 + 1), true, 1e18 + 1, 3000);
        _assertSwap(-5e18, false, 5e18, 3000);
        _assertSwap(-(10e18 - 1), true, 10e18 - 1, 3000);
        _assertSwap(-10e18, false, 10e18, 3000);
    }

    function testExactOutputMediumTier() public {
        _assertSwap(1e18 + 1, false, 1e18 + 1, 3000);
        _assertSwap(5e18, true, 5e18, 3000);
        _assertSwap(10e18 - 1, false, 10e18 - 1, 3000);
        _assertSwap(10e18, true, 10e18, 3000);
    }

    function testExactInputLargeTier() public {
        _assertSwap(-(10e18 + 1), true, 10e18 + 1, 6000);
        _assertSwap(-100e18, false, 100e18, 6000);
    }

    function testExactOutputLargeTier() public {
        _assertSwap(10e18 + 1, false, 10e18 + 1, 6000);
        _assertSwap(100e18, true, 100e18, 6000);
    }

    function testZeroSpecifiedAmountUsesSmallTier() public {
        _assertSwap(0, true, 0, 1500);
        _assertSwap(0, false, 0, 1500);
    }

    function testMinimumSignedAmountDoesNotOverflow() public {
        _assertSwap(type(int256).min, true, uint256(1) << 255, 6000);
    }

    function testMaximumSignedAmountUsesLargeTier() public {
        _assertSwap(type(int256).max, false, uint256(type(int256).max), 6000);
    }

    function testFeeSelectionDoesNotCarryOverBetweenSwaps() public {
        _assertSwap(-20e18, true, 20e18, 6000);
        _assertSwap(1, true, 1, 1500);
        _assertSwap(-2e18, true, 2e18, 3000);
        _assertSwap(1e18, false, 1e18, 1500);
    }

    function testEventUsesActualPoolAndOriginalSender() public {
        PoolKey memory secondKey = key;
        secondKey.currency0 = Currency.wrap(address(0));
        secondKey.tickSpacing = 10;
        address secondTrader = makeAddr("secondTrader");
        IPoolManager.SwapParams memory params = _swapParams(-3e18, false);
        bytes memory hookData = hex"deadbeef";

        vm.expectEmit(true, true, false, true, address(hook));
        emit TierFeeApplied(PoolIdLibrary.toId(secondKey), secondTrader, 3e18, 3000);
        vm.prank(address(manager));
        (bytes4 response, BeforeSwapDelta delta, uint24 fee) =
            hook.beforeSwap(secondTrader, secondKey, params, hookData);
        _assertResponse(response, delta, fee, 3000);
    }

    function testFuzzFeeForAmountMatchesScheduleAndCeiling(uint256 amount) public view {
        uint24 actualFee = hook.feeForAmount(amount);
        assertEq(uint256(actualFee), uint256(_expectedFee(amount)));
        assertLe(uint256(actualFee), uint256(FEE_CEILING));
    }

    function testFuzzSmallTierBothSigns(uint256 rawAmount, bool direction) public {
        uint256 amount = bound(rawAmount, 1, 1e18);
        _assertSwap(-int256(amount), direction, amount, 1500);
        _assertSwap(int256(amount), direction, amount, 1500);
    }

    function testFuzzMediumTierBothSigns(uint256 rawAmount, bool direction) public {
        uint256 amount = bound(rawAmount, 1e18 + 1, 10e18);
        _assertSwap(-int256(amount), direction, amount, 3000);
        _assertSwap(int256(amount), direction, amount, 3000);
    }

    function testFuzzLargeTierBothSigns(uint256 rawAmount, bool direction) public {
        uint256 amount = bound(rawAmount, 10e18 + 1, uint256(type(int256).max));
        _assertSwap(-int256(amount), direction, amount, 6000);
        _assertSwap(int256(amount), direction, amount, 6000);
    }

    function testFuzzSignedSwapAmount(int256 specified, bool direction) public {
        uint256 magnitude;
        if (specified == type(int256).min) {
            magnitude = uint256(1) << 255;
        } else if (specified < 0) {
            magnitude = uint256(-specified);
        } else {
            magnitude = uint256(specified);
        }
        _assertSwap(specified, direction, magnitude, _expectedFee(magnitude));
    }

    function _expectInvalidInitialization(uint24 poolFee) internal {
        PoolKey memory invalidKey = key;
        invalidKey.fee = poolFee;
        vm.prank(address(manager));
        vm.expectRevert(VolumeStepFeeHook.DynamicFeeRequired.selector);
        hook.beforeInitialize(trader, invalidKey, SQRT_PRICE_X96);
    }

    function _swapParams(int256 specified, bool direction)
        internal
        pure
        returns (IPoolManager.SwapParams memory)
    {
        return IPoolManager.SwapParams({
            zeroForOne: direction,
            amountSpecified: specified,
            sqrtPriceLimitX96: direction ? SQRT_PRICE_X96 - 1 : SQRT_PRICE_X96 + 1
        });
    }

    function _expectedFee(uint256 magnitude) internal pure returns (uint24) {
        if (magnitude <= 1e18) return 1500;
        if (magnitude <= 10e18) return 3000;
        return 6000;
    }

    function _assertSwap(
        int256 specified,
        bool direction,
        uint256 expectedMagnitude,
        uint24 expectedFee
    ) internal {
        PoolKey memory swapKey = key;
        IPoolManager.SwapParams memory params = _swapParams(specified, direction);
        PoolId expectedPoolId = PoolIdLibrary.toId(swapKey);

        vm.expectEmit(true, true, false, true, address(hook));
        emit TierFeeApplied(expectedPoolId, trader, expectedMagnitude, expectedFee);
        vm.prank(address(manager));
        (bytes4 response, BeforeSwapDelta delta, uint24 fee) =
            hook.beforeSwap(trader, swapKey, params, new bytes(0));

        _assertResponse(response, delta, fee, expectedFee);
    }

    function _assertResponse(
        bytes4 response,
        BeforeSwapDelta delta,
        uint24 flaggedFee,
        uint24 expectedFee
    ) internal pure {
        assertTrue(response == IHooks.beforeSwap.selector, "Incorrect callback selector");
        assertEq(BeforeSwapDelta.unwrap(delta), int256(0), "Unexpected swap delta");
        assertEq(int256(delta.getSpecifiedDelta()), int256(0));
        assertEq(int256(delta.getUnspecifiedDelta()), int256(0));
        assertTrue((flaggedFee & OVERRIDE_FLAG) != 0, "Missing LP fee override flag");
        assertTrue((flaggedFee & DYNAMIC_FLAG) == 0, "Unexpected dynamic marker in return fee");
        assertEq(uint256(flaggedFee), uint256(expectedFee | OVERRIDE_FLAG));
        uint24 unflaggedFee = flaggedFee & ~OVERRIDE_FLAG;
        assertEq(uint256(unflaggedFee), uint256(expectedFee));
        assertLe(uint256(unflaggedFee), uint256(FEE_CEILING), "LP fee exceeds hard ceiling");
    }
}
