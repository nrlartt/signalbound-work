// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import "forge-std/Test.sol";
import {SunriseCooldownHook} from "../src/SunriseCooldownHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract SunriseCooldownHookTest is Test {
    SunriseCooldownHook hook;
    IPoolManager manager;
    PoolKey keyA;
    PoolKey keyB;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new SunriseCooldownHookTestHarness(manager);

        keyA = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
        keyB = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x2)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
    }

    function _swap(PoolKey memory key, address sender) internal {
        vm.prank(address(manager), sender);
        hook.beforeSwap(address(0), key, _emptyParams(), new bytes(0));
    }

    function _emptyParams() internal pure returns (IPoolManager.SwapParams memory) {
        return IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -1,
            sqrtPriceLimitX96: 0
        });
    }

    function testFirstSwapSucceeds() public {
        _swap(keyA, address(0x10));
    }

    function testRepeatedSwapTooSoonReverts() public {
        address sender = address(0x10);
        _swap(keyA, sender);
        vm.expectPartialRevert(SunriseCooldownHook.SwapCooldownActive.selector);
        _swap(keyA, sender);
    }

    function testSwapExactlySixtySecondsLaterSucceeds() public {
        address sender = address(0x10);
        _swap(keyA, sender);
        vm.warp(block.timestamp + 60);
        _swap(keyA, sender);
    }

    function testIndependenceBetweenPoolsAndSenders() public {
        address senderA = address(0x10);
        address senderB = address(0x20);
        _swap(keyA, senderA);
        _swap(keyA, senderB);
        _swap(keyB, senderA);
    }
}

contract SunriseCooldownHookTestHarness is SunriseCooldownHook {
    constructor(IPoolManager poolManager) SunriseCooldownHook(poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
