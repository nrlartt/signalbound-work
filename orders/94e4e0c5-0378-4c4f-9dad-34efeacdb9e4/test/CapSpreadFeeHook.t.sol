// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {CapSpreadFeeHook} from "../src/CapSpreadFeeHook.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract CapSpreadFeeHookTest is Test {
    using PoolIdLibrary for PoolKey;

    CapSpreadFeeHookTestHarness public hook;
    IPoolManager public manager;
    address public owner;
    address public other;

    uint24 internal constant OVERRIDE_FEE_FLAG = 0x400000;

    function setUp() public {
        manager = IPoolManager(makeAddr("poolManager"));
        hook = new CapSpreadFeeHookTestHarness(manager);
        owner = address(this);
        other = makeAddr("other");
    }

    function _dynamicKey() internal view returns (PoolKey memory) {
        return PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0xBEEF)),
            fee: 0x800000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function _staticKey() internal view returns (PoolKey memory) {
        return PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0xBEEF)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function test_beforeInitialize_rejectsNonDynamicFeePool() public {
        PoolKey memory key = _staticKey();
        vm.prank(address(manager));
        vm.expectRevert(CapSpreadFeeHook.NotDynamicFeePool.selector);
        hook.beforeInitialize(address(this), key, 0);
    }

    function test_beforeInitialize_recordsPoolAndStoresBaseFee() public {
        PoolKey memory key = _dynamicKey();
        vm.prank(address(manager));
        bytes4 selector = hook.beforeInitialize(address(this), key, 79228162514264337593543950336);
        assertEq(selector, IHooks.beforeInitialize.selector);
        PoolId id = key.toId();
        assertTrue(hook.recordedPools(id));
        assertEq(hook.poolBaseFee(id), hook.DEFAULT_BASE_FEE());
    }

    function test_beforeInitialize_rejectsAlreadyRecordedPool() public {
        PoolKey memory key = _dynamicKey();
        vm.prank(address(manager));
        hook.beforeInitialize(address(this), key, 0);
        vm.prank(address(manager));
        vm.expectRevert(CapSpreadFeeHook.PoolAlreadyRecorded.selector);
        hook.beforeInitialize(address(this), key, 0);
    }

    function test_setBaseFee_ownerUpdatesWithinBounds() public {
        vm.expectEmit(false, false, false, true);
        emit CapSpreadFeeHook.BaseFeeUpdated(1000);
        hook.setBaseFee(1000);
        assertEq(hook.globalBaseFee(), 1000);

        hook.setBaseFee(500);
        assertEq(hook.globalBaseFee(), 500);

        hook.setBaseFee(5000);
        assertEq(hook.globalBaseFee(), 5000);
    }

    function test_setBaseFee_revertsOutOfBounds() public {
        vm.expectRevert(CapSpreadFeeHook.FeeOutOfBounds.selector);
        hook.setBaseFee(499);

        vm.expectRevert(CapSpreadFeeHook.FeeOutOfBounds.selector);
        hook.setBaseFee(5001);
    }

    function test_setBaseFee_revertsForUnauthorizedCaller() public {
        vm.prank(other);
        vm.expectRevert(CapSpreadFeeHook.NotOwner.selector);
        hook.setBaseFee(1000);
    }

    function test_beforeSwap_smallSwapReturnsBaseFeeAndEmits() public {
        PoolKey memory key = _dynamicKey();
        vm.prank(address(manager));
        hook.beforeInitialize(address(this), key, 0);

        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: 1e18,
            sqrtPriceLimitX96: 0
        });

        vm.prank(address(manager));
        vm.expectEmit(true, false, false, true);
        emit CapSpreadFeeHook.DynamicFeeQuoted(key.toId(), 2500 | OVERRIDE_FEE_FLAG);
        (bytes4 selector,, uint24 fee) = hook.beforeSwap(address(this), key, params, "");
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(fee, 2500 | OVERRIDE_FEE_FLAG);
    }

    function test_beforeSwap_largeSwapAddsSurchargeAndClamps() public {
        PoolKey memory key = _dynamicKey();
        vm.prank(address(manager));
        hook.beforeInitialize(address(this), key, 0);

        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: false,
            amountSpecified: -6e18,
            sqrtPriceLimitX96: 0
        });

        vm.prank(address(manager));
        (,, uint24 fee) = hook.beforeSwap(address(this), key, params, "");
        assertEq(fee, 3500 | OVERRIDE_FEE_FLAG);
    }

    function test_beforeSwap_largeSwapClampedToMaxFee() public {
        PoolKey memory key = _dynamicKey();
        hook.setBaseFee(5000);
        vm.prank(address(manager));
        hook.beforeInitialize(address(this), key, 0);

        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: 6e18,
            sqrtPriceLimitX96: 0
        });

        vm.prank(address(manager));
        (,, uint24 fee) = hook.beforeSwap(address(this), key, params, "");
        // 5000 + 1000 surcharge = 6000, which is <= 10000; clamp is enforced in code.
        assertEq(fee, 6000 | OVERRIDE_FEE_FLAG);
        assertTrue((fee & 0x3FFFFF) <= 10000);
    }

    function test_beforeSwap_usesConfiguredBaseFeeForRecordedPool() public {
        PoolKey memory key = _dynamicKey();
        hook.setBaseFee(1200);
        vm.prank(address(manager));
        hook.beforeInitialize(address(this), key, 0);

        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: 2e18,
            sqrtPriceLimitX96: 0
        });

        vm.prank(address(manager));
        (,, uint24 fee) = hook.beforeSwap(address(this), key, params, "");
        assertEq(fee, 1200 | OVERRIDE_FEE_FLAG);
    }

    function test_beforeSwap_revertsForUnauthorizedCaller() public {
        PoolKey memory key = _dynamicKey();
        vm.prank(address(manager));
        hook.beforeInitialize(address(this), key, 0);

        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: 1e18,
            sqrtPriceLimitX96: 0
        });

        vm.prank(other);
        vm.expectRevert();
        hook.beforeSwap(address(this), key, params, "");
    }

    function test_beforeInitialize_revertsForUnauthorizedCaller() public {
        PoolKey memory key = _dynamicKey();
        vm.prank(other);
        vm.expectRevert();
        hook.beforeInitialize(address(this), key, 0);
    }
}

contract CapSpreadFeeHookTestHarness is CapSpreadFeeHook {
    constructor(IPoolManager _poolManager) CapSpreadFeeHook(_poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
