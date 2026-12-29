// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {LandingLimitHook} from "../src/LandingLimitHook.sol";

contract LandingLimitHookTest is Test {
    IPoolManager public poolManager;
    LandingLimitHook public hook;
    PoolKey public key;

    function setUp() public {
        poolManager = IPoolManager(makeAddr("pm"));
        hook = new LandingLimitHookTestHarness(poolManager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
    }

    function testSwapAtLimitPasses() public {
        vm.prank(address(poolManager));
        (bytes4 sel,,) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: int256(1000e18), sqrtPriceLimitX96: 0}), "");
        assertEq(sel, hook.beforeSwap.selector);
    }

    function testSwapAboveLimitReverts() public {
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(LandingLimitHook.AmountExceedsLimit.selector, int256(1001e18), uint256(1000e18)));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: int256(1001e18), sqrtPriceLimitX96: 0}), "");
    }

    function testSwapNegativeAtLimitPasses() public {
        vm.prank(address(poolManager));
        (bytes4 sel,,) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: false, amountSpecified: -int256(1000e18), sqrtPriceLimitX96: 0}), "");
        assertEq(sel, hook.beforeSwap.selector);
    }

    function testSwapNegativeAboveLimitReverts() public {
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(LandingLimitHook.AmountExceedsLimit.selector, -int256(1001e18), uint256(1000e18)));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: false, amountSpecified: -int256(1001e18), sqrtPriceLimitX96: 0}), "");
    }
}

contract LandingLimitHookTestHarness is LandingLimitHook {
    constructor(IPoolManager _poolManager) LandingLimitHook(_poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
