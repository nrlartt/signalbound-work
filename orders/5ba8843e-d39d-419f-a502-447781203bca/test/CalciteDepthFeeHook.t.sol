// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {CalciteDepthFeeHook} from "../src/CalciteDepthFeeHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {BeforeSwapDelta} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract CalciteDepthFeeHookTest is Test {
    IPoolManager public poolManager;
    CalciteDepthFeeHook public hook;
    PoolKey public key;

    function setUp() public {
        poolManager = IPoolManager(makeAddr("poolManager"));
        hook = new CalciteDepthFeeHookTestHarness(poolManager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 0,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function _call(int256 amountSpecified, bool zeroForOne) internal returns (uint24) {
        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: zeroForOne,
            amountSpecified: amountSpecified,
            sqrtPriceLimitX96: 0
        });
        vm.prank(address(poolManager));
        (, , uint24 fee) = hook.beforeSwap(address(this), key, params, bytes(""));
        return fee;
    }

    function testLowBandPositiveDirection() public {
        assertEq(_call(0.5 ether, true), 500);
    }

    function testLowBandNegativeDirection() public {
        assertEq(_call(-0.5 ether, false), 500);
    }

    function testLowBoundary() public {
        assertEq(_call(1 ether, true), 500);
        assertEq(_call(-1 ether, false), 500);
    }

    function testMidBandPositiveDirection() public {
        assertEq(_call(5 ether, true), 2000);
    }

    function testMidBandNegativeDirection() public {
        assertEq(_call(-5 ether, false), 2000);
    }

    function testMidBoundary() public {
        assertEq(_call(10 ether, true), 2000);
        assertEq(_call(-10 ether, false), 2000);
    }

    function testHighBandPositiveDirection() public {
        assertEq(_call(11 ether, true), 7500);
    }

    function testHighBandNegativeDirection() public {
        assertEq(_call(-11 ether, false), 7500);
    }
}

contract CalciteDepthFeeHookTestHarness is CalciteDepthFeeHook {
    constructor(IPoolManager poolManager) CalciteDepthFeeHook(poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
