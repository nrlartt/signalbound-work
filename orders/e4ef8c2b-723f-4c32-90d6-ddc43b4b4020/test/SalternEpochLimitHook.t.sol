// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";

import {Test} from "forge-std/Test.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {SalternEpochLimitHook} from "../src/SalternEpochLimitHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";

contract SalternEpochLimitHookTest is Test {
    SalternEpochLimitHook hook;
    IPoolManager manager;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new SalternEpochLimitHookTestHarness(manager, 10, 2);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function testAllowsWithinCap() public {
        vm.prank(address(manager));
        (bytes4 sel,,) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        assertEq(sel, IHooks.beforeSwap.selector);
    }

    function testRevertsOnExcess() public {
        vm.startPrank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        vm.expectRevert(SalternEpochLimitHook.EpochSwapCapReached.selector);
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        vm.stopPrank();
    }

    function testResetsCounterAcrossEpochBoundary() public {
        vm.startPrank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        vm.stopPrank();

        vm.roll(block.number + 10);

        vm.prank(address(manager));
        (bytes4 sel,,) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        assertEq(sel, IHooks.beforeSwap.selector);
    }
}

contract SalternEpochLimitHookTestHarness is SalternEpochLimitHook {
    constructor(IPoolManager _poolManager, uint256 _epochLengthBlocks, uint256 _maxSwapsPerEpoch) SalternEpochLimitHook(_poolManager, _epochLengthBlocks, _maxSwapsPerEpoch) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
