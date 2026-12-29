// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {FourSixSplitHook} from "../src/FourSixSplitHook.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {BeforeSwapDelta} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract FourSixSplitHookTest is Test {
    FourSixSplitHook hook;
    IPoolManager manager;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(address(0xBEEF));
        hook = new FourSixSplitHookTestHarness(manager, 10);
        key = PoolKey({
            currency0: Currency.wrap(address(0x1)),
            currency1: Currency.wrap(address(0x2)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
    }

    function _beforeSwap(bool zf, int256 amt) internal returns (uint24 fee) {
        IPoolManager.SwapParams memory p = IPoolManager.SwapParams({
            zeroForOne: zf,
            amountSpecified: amt,
            sqrtPriceLimitX96: 0
        });
        vm.prank(address(manager));
        (, , fee) = hook.beforeSwap(address(this), key, p, "");
    }

    function testDecay() public {
        _beforeSwap(true, -10e18);
        vm.roll(block.number + 20);
        uint24 fee = _beforeSwap(true, -1e18);
        assertEq(fee, 6000);
    }

    function testDirection() public {
        uint24 firstFee = _beforeSwap(true, -5e18);
        uint24 secondFee = _beforeSwap(false, -5e18);
        assertEq(firstFee, 5000);
        assertEq(secondFee, 4000);
    }

    function testDeadBand() public {
        uint24 fee = _beforeSwap(true, -1e15);
        assertEq(fee, 5000);
    }

    function testFeeValues() public {
        for (uint256 i = 0; i < 5; i++) {
            uint24 fee = _beforeSwap(true, -1e18);
            assertTrue(fee == 4000 || fee == 5000 || fee == 6000);
        }
    }
}

contract FourSixSplitHookTestHarness is FourSixSplitHook {
    constructor(IPoolManager manager, uint256 _decayBlocks) FourSixSplitHook(manager, _decayBlocks) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
