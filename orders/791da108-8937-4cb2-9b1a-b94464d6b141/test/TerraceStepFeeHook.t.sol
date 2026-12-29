// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {TerraceStepFeeHook} from "../src/TerraceStepFeeHook.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {LPFeeLibrary} from "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";

contract MockPoolManager {
    int24 public currentTick;

    function setTick(int24 tick) external {
        currentTick = tick;
    }

    function extsload(bytes32) external view returns (bytes32) {
        uint256 packed = uint256(uint24(currentTick)) << 160;
        return bytes32(packed);
    }
}

contract TerraceStepFeeHookTest is Test {
    using PoolIdLibrary for PoolKey;

    TerraceStepFeeHookTestHarness public hook;
    MockPoolManager public manager;
    PoolKey public key;

    function setUp() public {
        manager = new MockPoolManager();
        hook = new TerraceStepFeeHookTestHarness(IPoolManager(address(manager)));
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
        vm.prank(address(manager));
        hook.afterInitialize(address(this), key, 0, 1000);
        manager.setTick(1000);
    }

    function testNearBelow() public {
        manager.setTick(950);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(
            address(this),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}),
            ""
        );
        assertEq(fee, 500 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testNearAbove() public {
        manager.setTick(1050);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(
            address(this),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}),
            ""
        );
        assertEq(fee, 500 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testMidBelow() public {
        manager.setTick(600);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(
            address(this),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}),
            ""
        );
        assertEq(fee, 3000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testMidAbove() public {
        manager.setTick(1400);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(
            address(this),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}),
            ""
        );
        assertEq(fee, 3000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testFarBelow() public {
        manager.setTick(100);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(
            address(this),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}),
            ""
        );
        assertEq(fee, 10000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testFarAbove() public {
        manager.setTick(1600);
        vm.prank(address(manager));
        (, , uint24 fee) = hook.beforeSwap(
            address(this),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}),
            ""
        );
        assertEq(fee, 10000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }
}

contract TerraceStepFeeHookTestHarness is TerraceStepFeeHook {
    constructor(IPoolManager manager) TerraceStepFeeHook(manager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
