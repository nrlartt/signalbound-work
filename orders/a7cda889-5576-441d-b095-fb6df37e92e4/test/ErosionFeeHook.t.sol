// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import "forge-std/Test.sol";
import {ErosionFeeHook} from "../src/ErosionFeeHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract ErosionFeeHookTest is Test {
    ErosionFeeHook hook;
    IPoolManager manager;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new ErosionFeeHookTestHarness(manager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function _init() internal {
        vm.prank(address(manager));
        hook.afterInitialize(address(0), key, 0, 0);
    }

    function testFeeAtInit() public {
        _init();
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(address(0), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 10000);
    }

    function testFeeJustBeforeFirstHour() public {
        _init();
        vm.warp(block.timestamp + 3599);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(address(0), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 10000);
    }

    function testFeeAfterSeveralHours() public {
        _init();
        vm.warp(block.timestamp + 3 * 3600);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(address(0), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 7000);
    }

    function testFeeFloor() public {
        _init();
        vm.warp(block.timestamp + 100 * 3600);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(address(0), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 2000);
    }
}

contract ErosionFeeHookTestHarness is ErosionFeeHook {
    constructor(IPoolManager _poolManager) ErosionFeeHook(_poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
