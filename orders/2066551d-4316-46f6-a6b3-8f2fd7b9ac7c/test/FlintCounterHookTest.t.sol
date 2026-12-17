// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import "forge-std/Test.sol";

import {BalanceDelta, BalanceDeltaLibrary} from "@uniswap/v4-core/src/types/BalanceDelta.sol";
import {BeforeSwapDelta} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {ImmutableState} from "@uniswap/v4-periphery/src/base/ImmutableState.sol";

import {FlintCounterHook} from "../src/FlintCounterHook.sol";

contract FlintCounterHookTest is Test {
    FlintCounterHook public hook;
    IPoolManager public poolManager;
    address public owner;
    PoolKey public poolKey;
    IPoolManager.SwapParams public swapParams;
    bytes public hookData;
    BalanceDelta public zeroDelta;

    function setUp() public {
        owner = makeAddr("owner");
        poolManager = IPoolManager(address(0));
        poolKey = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });
        swapParams = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: 1000000000000000000,
            sqrtPriceLimitX96: 0
        });
        hookData = new bytes(0);
        zeroDelta = BalanceDeltaLibrary.ZERO_DELTA;
        hook = new FlintCounterHookTestHarness(poolManager, owner);
    }

    function testAfterSwapIncrementsSwapCount() public {
        vm.prank(address(poolManager));
        hook.afterSwap(address(0), poolKey, swapParams, zeroDelta, hookData);
        vm.prank(address(poolManager));
        hook.afterSwap(address(0), poolKey, swapParams, zeroDelta, hookData);
        assertEq(hook.swapCount(), 2, "swapCount should be 2");
    }

    function testBeforeSwapDoesNotIncrement() public {
        vm.prank(address(poolManager));
        hook.beforeSwap(address(0), poolKey, swapParams, hookData);
        assertEq(hook.swapCount(), 0, "swapCount should remain 0");
    }

    function testNonPoolManagerReverts() public {
        vm.prank(makeAddr("notPoolManager"));
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.afterSwap(address(0), poolKey, swapParams, zeroDelta, hookData);
    }

    function testResetIsOwnerOnly() public {
        vm.prank(address(poolManager));
        hook.afterSwap(address(0), poolKey, swapParams, zeroDelta, hookData);
        assertEq(hook.swapCount(), 1, "swapCount should be 1");

        vm.prank(makeAddr("notOwner"));
        vm.expectRevert(FlintCounterHook.NotOwner.selector);
        hook.reset();

        assertEq(hook.swapCount(), 1, "swapCount should remain 1");
    }

    function testResetZeroesAndEmits() public {
        vm.prank(address(poolManager));
        hook.afterSwap(address(0), poolKey, swapParams, zeroDelta, hookData);
        assertEq(hook.swapCount(), 1, "swapCount should be 1");

        vm.expectEmit(true, true, false, true);
        emit FlintCounterHook.Reset(owner, 1);
        vm.prank(owner);
        hook.reset();

        assertEq(hook.swapCount(), 0, "swapCount should be 0");
    }
}

contract FlintCounterHookTestHarness is FlintCounterHook {
    constructor(IPoolManager manager, address _owner) FlintCounterHook(manager, _owner) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
