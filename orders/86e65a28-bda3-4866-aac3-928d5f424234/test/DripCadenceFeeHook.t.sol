// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {DripCadenceFeeHook} from "../src/DripCadenceFeeHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract DripCadenceFeeHookTest is Test {
    DripCadenceFeeHook hook;
    IPoolManager manager;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new DripCadenceFeeHookTestHarness(manager, 1000, 5000, 10);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function _swap() internal returns (uint24 fee) {
        vm.prank(address(manager));
        (, , fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }

    function testCalmAfterQuiet() public {
        _swap();
        vm.roll(block.number + 10);
        uint24 fee = _swap();
        assertEq(fee, 1000);
    }

    function testBurstWhenQuietBlocksZero() public {
        DripCadenceFeeHook h = new DripCadenceFeeHookTestHarness(manager, 1000, 5000, 0);
        PoolKey memory k = key;
        k.hooks = IHooks(address(h));
        vm.prank(address(manager));
        (, , uint24 fee) = h.beforeSwap(address(this), k, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 5000);
    }

    function testRampLinear() public {
        _swap();
        vm.roll(block.number + 5);
        uint24 fee = _swap();
        uint256 expected = 1000 + (5000 - 1000) * (10 - 5) / 10;
        assertEq(fee, uint24(expected));
    }

    function testClampMaxFee() public {
        DripCadenceFeeHook h = new DripCadenceFeeHookTestHarness(manager, 1000000, 1000000, 10);
        PoolKey memory k = key;
        k.hooks = IHooks(address(h));
        vm.prank(address(manager));
        (, , uint24 fee) = h.beforeSwap(address(this), k, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        assertLe(fee, 1000000);
    }

    function testFuzzFeeClamp(uint256 elapsed) public {
        vm.assume(elapsed <= 100);
        _swap();
        vm.roll(block.number + elapsed);
        uint24 fee = _swap();
        if (elapsed >= 10) {
            assertEq(fee, 1000);
        } else {
            uint256 expected = 1000 + (5000 - 1000) * (10 - elapsed) / 10;
            assertEq(fee, uint24(expected));
        }
        assertTrue(fee >= 1000 && fee <= 5000);
    }

    function testFuzzQuietBlocksZero(uint256 elapsed) public {
        vm.assume(elapsed <= 100);
        DripCadenceFeeHook h = new DripCadenceFeeHookTestHarness(manager, 1000, 5000, 0);
        PoolKey memory k = key;
        k.hooks = IHooks(address(h));
        vm.prank(address(manager));
        (, , uint24 fee) = h.beforeSwap(address(this), k, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 5000);
    }
}

contract DripCadenceFeeHookTestHarness is DripCadenceFeeHook {
    constructor(IPoolManager _poolManager, uint24 _calmFee, uint24 _burstFee, uint256 _quietBlocks) DripCadenceFeeHook(_poolManager, _calmFee, _burstFee, _quietBlocks) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
