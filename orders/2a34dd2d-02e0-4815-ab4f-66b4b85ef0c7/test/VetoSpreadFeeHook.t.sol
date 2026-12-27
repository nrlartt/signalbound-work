// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";

import "forge-std/Test.sol";

import {VetoSpreadFeeHook} from "../src/VetoSpreadFeeHook.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BalanceDelta} from "@uniswap/v4-core/src/types/BalanceDelta.sol";

/// @notice Minimal PoolManager double exposing only extsload for StateLibrary.getSlot0.
contract MockPoolManager {
    uint256 internal constant POOLS_SLOT = 6;
    mapping(bytes32 => bytes32) public slots;

    function setSlot0(PoolId poolId, uint160 sqrtPriceX96, int24 tick, uint24 protocolFee, uint24 lpFee) external {
        bytes32 stateSlot = keccak256(abi.encodePacked(PoolId.unwrap(poolId), bytes32(POOLS_SLOT)));
        bytes32 data;
        data |= bytes32(uint256(sqrtPriceX96));
        data |= bytes32(uint256(uint24(tick))) << 160;
        data |= bytes32(uint256(protocolFee)) << 184;
        data |= bytes32(uint256(lpFee)) << 208;
        slots[stateSlot] = data;
    }

    function extsload(bytes32 slot) external view returns (bytes32) {
        return slots[slot];
    }
}

/// @notice Test harness that bypasses hook address permission validation.
contract VetoSpreadFeeHookTestHarness is VetoSpreadFeeHook {
    constructor(IPoolManager _poolManager,
        uint24 _baseFee,
        uint24 _coeff,
        uint24 _minFee,
        uint24 _maxFee) VetoSpreadFeeHook(_poolManager, _baseFee, _coeff, _minFee, _maxFee) {}
    function validateHookAddress(BaseHook) internal pure override {}
}

contract VetoSpreadFeeHookTest is Test {
    using PoolIdLibrary for PoolKey;

    VetoSpreadFeeHook hook;
    MockPoolManager mockManager;
    IPoolManager manager;
    PoolKey key;
    PoolId poolId;

    function setUp() public {
        mockManager = new MockPoolManager();
        manager = IPoolManager(address(mockManager));
        hook = new VetoSpreadFeeHookTestHarness(manager, 3000, 10, 1000, 100000);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x5678)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
        poolId = key.toId();
    }

    function _setTick(int24 tick) internal {
        mockManager.setSlot0(poolId, 0, tick, 0, 0);
    }

    function _swapParams() internal pure returns (IPoolManager.SwapParams memory) {
        return IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0});
    }

    function _callBeforeSwap() internal returns (bytes4 selector, uint24 fee) {
        vm.prank(address(manager));
        (selector,, fee) = hook.beforeSwap(address(this), key, _swapParams(), "");
    }

    function _callAfterSwap() internal {
        vm.prank(address(manager));
        hook.afterSwap(address(this), key, _swapParams(), BalanceDelta.wrap(0), "");
    }

    function testConstructorSetsConfig() public view {
        assertEq(hook.baseFee(), 3000);
        assertEq(hook.coeff(), 10);
        assertEq(hook.minFee(), 1000);
        assertEq(hook.maxFee(), 100000);
    }

    function testConstructorRevertsOnInvalidBounds() public {
        vm.expectRevert(VetoSpreadFeeHook.InvalidFeeBounds.selector);
        new VetoSpreadFeeHookTestHarness(manager, 3000, 10, 200000, 100000);
    }

    function testConstructorRevertsOnFeeExceedsCap() public {
        vm.expectRevert(VetoSpreadFeeHook.FeeExceedsCap.selector);
        new VetoSpreadFeeHookTestHarness(manager, 3000, 10, 1000, 1000001);
    }

    function testGetHookPermissionsEnablesOnlyBeforeAndAfterSwap() public view {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeSwap);
        assertTrue(p.afterSwap);
        assertFalse(p.beforeInitialize);
        assertFalse(p.afterInitialize);
        assertFalse(p.beforeAddLiquidity);
        assertFalse(p.afterAddLiquidity);
        assertFalse(p.beforeRemoveLiquidity);
        assertFalse(p.afterRemoveLiquidity);
        assertFalse(p.beforeDonate);
        assertFalse(p.afterDonate);
    }

    function testBeforeSwapNoPriorTickUsesBaseFee() public {
        _setTick(100);
        (bytes4 selector, uint24 fee) = _callBeforeSwap();
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(fee, 3000 | 0x800000);
    }

    function testAfterSwapRecordsObservedTick() public {
        _setTick(250);
        _callAfterSwap();
        assertTrue(hook.hasLastTick(poolId));
        assertEq(hook.lastTick(poolId), 250);
    }

    function testAfterSwapUpdatesObservedTickOnSubsequentSwap() public {
        _setTick(250);
        _callAfterSwap();
        _setTick(-40);
        _callAfterSwap();
        assertEq(hook.lastTick(poolId), -40);
    }

    function testPositiveDisplacementComputesQuadraticFee() public {
        _setTick(100);
        _callAfterSwap();

        _setTick(130);
        (, uint24 fee) = _callBeforeSwap();
        uint24 expected = uint24(3000 + 10 * 30 * 30);
        assertEq(fee, expected | 0x800000);
    }

    function testNegativeDisplacementUsesAbsoluteValue() public {
        _setTick(100);
        _callAfterSwap();

        _setTick(70);
        (, uint24 fee) = _callBeforeSwap();
        uint24 expected = uint24(3000 + 10 * 30 * 30);
        assertEq(fee, expected | 0x800000);
    }

    function testZeroDisplacementUsesBaseFee() public {
        _setTick(100);
        _callAfterSwap();

        _setTick(100);
        (, uint24 fee) = _callBeforeSwap();
        assertEq(fee, 3000 | 0x800000);
    }

    function testClampToMinFee() public {
        VetoSpreadFeeHook lowHook = new VetoSpreadFeeHookTestHarness(manager, 500, 0, 1000, 100000);
        PoolKey memory lowKey = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x5678)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(lowHook))
        });
        PoolId lowId = lowKey.toId();
        mockManager.setSlot0(lowId, 0, 10, 0, 0);
        vm.prank(address(manager));
        lowHook.afterSwap(address(this), lowKey, _swapParams(), BalanceDelta.wrap(0), "");

        mockManager.setSlot0(lowId, 0, 12, 0, 0);
        vm.prank(address(manager));
        (,, uint24 fee) = lowHook.beforeSwap(address(this), lowKey, _swapParams(), "");
        assertEq(fee, 1000 | 0x800000);
    }

    function testClampToMaxFee() public {
        _setTick(100);
        _callAfterSwap();

        _setTick(1000);
        (, uint24 fee) = _callBeforeSwap();
        assertEq(fee, 100000 | 0x800000);
    }

    function testFeeCapBoundaryAccepted() public {
        VetoSpreadFeeHook capped = new VetoSpreadFeeHookTestHarness(manager, 1000, 0, 1000, 1000000);
        assertEq(capped.maxFee(), 1000000);
    }

    function testDynamicFeeFlagAlwaysSet() public {
        _setTick(0);
        (, uint24 feeNoPrior) = _callBeforeSwap();
        assertTrue((feeNoPrior & 0x800000) == 0x800000);

        _callAfterSwap();
        _setTick(10);
        (, uint24 feeWithPrior) = _callBeforeSwap();
        assertTrue((feeWithPrior & 0x800000) == 0x800000);
    }
}
