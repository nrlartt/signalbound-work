// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {ImmutableState} from "@uniswap/v4-periphery/src/base/ImmutableState.sol";

import {Test} from "forge-std/Test.sol";
import {MirrorWindowHook} from "../src/MirrorWindowHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";


contract MirrorWindowHookTest is Test {
    MirrorWindowHook hook;
    IPoolManager manager;

    function setUp() public {
        manager = IPoolManager(address(0xBEEF));
        hook = new MirrorWindowHookTestHarness(manager);
        hook.setWindow(100, 200);
    }

    function testSwapInsideWindow() public {
        vm.warp(100);
        vm.prank(address(manager));
        (bytes4 selector,,) = hook.beforeSwap(address(0), PoolKey(Currency.wrap(address(0)), Currency.wrap(address(0)), 3000, 60, IHooks(address(hook))), IPoolManager.SwapParams(false, 1, 0), "");
        assertEq(selector, IHooks.beforeSwap.selector);
    }

    function testSwapOutsideWindowReverts() public {
        vm.warp(300);
        vm.prank(address(manager));
        vm.expectRevert(MirrorWindowHook.OutsideMirrorWindow.selector);
        hook.beforeSwap(address(0), PoolKey(Currency.wrap(address(0)), Currency.wrap(address(0)), 3000, 60, IHooks(address(hook))), IPoolManager.SwapParams(false, 1, 0), "");
    }

    function testWrappedWindow() public {
        hook.setWindow(86300, 100);
        vm.warp(86350);
        vm.prank(address(manager));
        (bytes4 selector,,) = hook.beforeSwap(address(0), PoolKey(Currency.wrap(address(0)), Currency.wrap(address(0)), 3000, 60, IHooks(address(hook))), IPoolManager.SwapParams(false, 1, 0), "");
        assertEq(selector, IHooks.beforeSwap.selector);
    }

    function testNotPoolManagerReverts() public {
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeSwap(address(0), PoolKey(Currency.wrap(address(0)), Currency.wrap(address(0)), 3000, 60, IHooks(address(hook))), IPoolManager.SwapParams(false, 1, 0), "");
    }
}

contract MirrorWindowHookTestHarness is MirrorWindowHook {
    constructor(IPoolManager manager) MirrorWindowHook(manager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
