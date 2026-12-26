// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {LidarBatchFeeHook} from "../src/LidarBatchFeeHook.sol";

contract LidarBatchFeeHookTest is Test {
    IPoolManager manager;
    LidarBatchFeeHook hook;
    PoolKey key;
    PoolId id;

    function setUp() public {
        manager = IPoolManager(makeAddr("manager"));
        hook = new LidarBatchFeeHookTestHarness(manager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
        id = PoolIdLibrary.toId(key);
    }

    function _swap() internal returns (uint24) {
        (, , uint24 fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -1e18,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
        return fee;
    }

    function testFirstSwapGets1000() public {
        vm.prank(address(manager));
        uint24 fee = _swap();
        assertEq(fee & ~uint24(0x400000), 1000);
    }

    function testSubsequentSameBlockStepsUpAndCaps() public {
        vm.startPrank(address(manager));
        for (uint256 i = 0; i < 10; i++) {
            uint24 fee = _swap();
            uint24 expected = uint24(1000 + i * 500);
            if (expected > 5000) expected = 5000;
            assertEq(fee & ~uint24(0x400000), expected);
        }
        vm.stopPrank();
    }

    function testVmRollResetsTo1000() public {
        vm.startPrank(address(manager));
        _swap();
        _swap();
        vm.roll(block.number + 1);
        uint24 fee = _swap();
        assertEq(fee & ~uint24(0x400000), 1000);
        vm.stopPrank();
    }
}

contract LidarBatchFeeHookTestHarness is LidarBatchFeeHook {
    constructor(IPoolManager _manager) LidarBatchFeeHook(_manager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
