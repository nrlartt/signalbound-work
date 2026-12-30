// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {TerraceWindowHook} from "../src/TerraceWindowHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract TerraceWindowHookTest is Test {
    TerraceWindowHook hook;
    IPoolManager manager;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(makeAddr("manager"));
        hook = new TerraceWindowHookTestHarness(manager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function testOpeningSecondOfHour() public {
        vm.warp(3600);
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }

    function testLastSecondBeforeHalfHour() public {
        vm.warp(3600 + 1799);
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }

    function testFirstSecondAfterHalfHour() public {
        vm.warp(3600 + 1800);
        vm.prank(address(manager));
        vm.expectRevert(TerraceWindowHook.WindowClosed.selector);
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }

    function testCloseToEndOfHour() public {
        vm.warp(3600 + 3599);
        vm.prank(address(manager));
        vm.expectRevert(TerraceWindowHook.WindowClosed.selector);
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }
}

contract TerraceWindowHookTestHarness is TerraceWindowHook {
    constructor(IPoolManager manager) TerraceWindowHook(manager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
