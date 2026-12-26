// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {FogSeasonCapHook} from "../src/FogSeasonCapHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract FogSeasonCapHookTest is Test {
    using PoolIdLibrary for PoolKey;

    FogSeasonCapHook hook;
    IPoolManager manager;
    address steward = address(0x1234);
    PoolKey key;
    PoolId poolId;

    function setUp() public {
        manager = IPoolManager(address(0xBEEF));
        hook = new FogSeasonCapHookTestHarness(manager, steward);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
        poolId = key.toId();
    }

    function testBeforeSwapTracksVolume() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -10,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
        assertEq(hook.cumulativeBlockVolume(poolId), 10);
    }

    function testRevertWhenCapExceeded() public {
        vm.prank(steward);
        hook.setMaxBlockVolume(poolId, 10);
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -10,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(FogSeasonCapHook.BlockVolumeCapExceeded.selector, poolId, 15, 10));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -5,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
    }

    function testResetOnNewBlock() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -10,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
        vm.roll(block.number + 1);
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -5,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
        assertEq(hook.cumulativeBlockVolume(poolId), 5);
    }

    function testStewardTunesCap() public {
        vm.prank(steward);
        hook.setMaxBlockVolume(poolId, 42);
        assertEq(hook.maxBlockVolume(poolId), 42);
    }
}

contract FogSeasonCapHookTestHarness is FogSeasonCapHook {
    constructor(IPoolManager _poolManager, address _steward) FogSeasonCapHook(_poolManager, _steward) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
