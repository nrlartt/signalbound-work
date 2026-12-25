// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {NightTariffWindowHook} from "../src/NightTariffWindowHook.sol";

contract NightTariffWindowHookTest is Test {
    using PoolIdLibrary for PoolKey;

    NightTariffWindowHook hook;
    IPoolManager manager;
    address scheduler;
    PoolKey key;
    PoolId id;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        scheduler = makeAddr("scheduler");
        hook = new NightTariffWindowHookTestHarness(manager, scheduler);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x5678)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
        id = key.toId();
    }

    function _configure(uint64 start, uint64 end, bool active) internal {
        vm.prank(scheduler);
        hook.configureWindow(id, start, end, active);
    }

    function testBeforeWindowRevert() public {
        _configure(uint64(block.timestamp + 100), uint64(block.timestamp + 200), true);
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(NightTariffWindowHook.OutsideDispatchWindow.selector, id, uint64(block.timestamp)));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), new bytes(0));
    }

    function testInsideWindowSuccess() public {
        _configure(uint64(block.timestamp), uint64(block.timestamp + 200), true);
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), new bytes(0));
        assertEq(hook.windowSwaps(id), 1);
    }

    function testAfterWindowRevert() public {
        _configure(uint64(block.timestamp), uint64(block.timestamp + 100), true);
        vm.warp(block.timestamp + 200);
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(NightTariffWindowHook.OutsideDispatchWindow.selector, id, uint64(block.timestamp)));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), new bytes(0));
    }

    function testInactiveWindowRevert() public {
        _configure(uint64(block.timestamp), uint64(block.timestamp + 200), false);
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(NightTariffWindowHook.OutsideDispatchWindow.selector, id, uint64(block.timestamp)));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), new bytes(0));
    }

    function testSchedulerOnlyAccess() public {
        vm.prank(makeAddr("other"));
        vm.expectRevert(NightTariffWindowHook.NotScheduler.selector);
        hook.configureWindow(id, uint64(block.timestamp), uint64(block.timestamp + 10), true);
    }
}

contract NightTariffWindowHookTestHarness is NightTariffWindowHook {
    constructor(IPoolManager _manager, address _scheduler) NightTariffWindowHook(_manager, _scheduler) {}
    function validateHookAddress(BaseHook) internal pure override {}
}