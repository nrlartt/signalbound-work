// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {ImmutableState} from "@uniswap/v4-periphery/src/base/ImmutableState.sol";

import "forge-std/Test.sol";
import {BurstGuardFeeHook} from "../src/BurstGuardFeeHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";


contract BurstGuardFeeHookTest is Test {
    BurstGuardFeeHook hook;
    IPoolManager manager;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new BurstGuardFeeHookTestHarness(manager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1)),
            fee: 0x800000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function test_beforeInitialize_dynamicFee_ok() public {
        vm.prank(address(manager));
        bytes4 sel = hook.beforeInitialize(address(this), key, 0);
        assertEq(sel, IHooks.beforeInitialize.selector);
    }

    function test_beforeInitialize_nonDynamic_reverts() public {
        PoolKey memory k2 = key;
        k2.fee = 3000;
        vm.prank(address(manager));
        vm.expectRevert(BurstGuardFeeHook.NotDynamicFee.selector);
        hook.beforeInitialize(address(this), k2, 0);
    }

    function test_beforeInitialize_unauthorized_reverts() public {
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeInitialize(address(this), key, 0);
    }

    function test_calm_swap_returns_base_fee() public {
        vm.prank(address(manager));
        (bytes4 sel, , uint24 fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1e18, sqrtPriceLimitX96: 0}), bytes(""));
        assertEq(sel, IHooks.beforeSwap.selector);
        assertEq(fee, 2000);
    }

    function test_burst_swap_returns_burst_fee() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1e18, sqrtPriceLimitX96: 0}), bytes(""));
        vm.warp(block.timestamp + 5);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1e18, sqrtPriceLimitX96: 0}), bytes(""));
        assertEq(fee, 5000);
    }

    function test_calm_after_window_returns_base_fee() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1e18, sqrtPriceLimitX96: 0}), bytes(""));
        vm.warp(block.timestamp + 13);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1e18, sqrtPriceLimitX96: 0}), bytes(""));
        assertEq(fee, 2000);
    }

    function test_beforeSwap_unauthorized_reverts() public {
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1e18, sqrtPriceLimitX96: 0}), bytes(""));
    }
}

contract BurstGuardFeeHookTestHarness is BurstGuardFeeHook {
    constructor(IPoolManager _poolManager) BurstGuardFeeHook(_poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
