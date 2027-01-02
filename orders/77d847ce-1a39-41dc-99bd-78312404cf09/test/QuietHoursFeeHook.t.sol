// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import "forge-std/Test.sol";
import {QuietHoursFeeHook} from "../src/QuietHoursFeeHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BeforeSwapDelta} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract QuietHoursFeeHookTest is Test {
    QuietHoursFeeHook hook;
    IPoolManager manager;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new QuietHoursFeeHookTestHarness(manager);
    }

    function _key(bool dynamic) internal pure returns (PoolKey memory) {
        return PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: dynamic ? 0x800000 : 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });
    }

    function test_beforeInitialize_rejectsNonDynamic() public {
        vm.prank(address(manager));
        vm.expectRevert(QuietHoursFeeHook.NotDynamicFeePool.selector);
        hook.beforeInitialize(address(this), _key(false), 0);
    }

    function test_beforeInitialize_acceptsDynamic() public {
        vm.prank(address(manager));
        bytes4 r = hook.beforeInitialize(address(this), _key(true), 0);
        assertEq(r, IHooks.beforeInitialize.selector);
    }

    function test_beforeSwap_activeHour() public {
        // 12:00 UTC
        vm.warp(12 * 3600);
        vm.prank(address(manager));
        (bytes4 sel, BeforeSwapDelta delta, uint24 fee) = hook.beforeSwap(address(this), _key(true), IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        assertEq(sel, IHooks.beforeSwap.selector);
        assertEq(fee, 2000);
    }

    function test_beforeSwap_offPeak() public {
        vm.warp(2 * 3600);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(address(this), _key(true), IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 4500);
    }

    function test_beforeSwap_unauthorized() public {
        vm.expectRevert();
        hook.beforeSwap(address(this), _key(true), IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }
}

contract QuietHoursFeeHookTestHarness is QuietHoursFeeHook {
    constructor(IPoolManager _poolManager) QuietHoursFeeHook(_poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
