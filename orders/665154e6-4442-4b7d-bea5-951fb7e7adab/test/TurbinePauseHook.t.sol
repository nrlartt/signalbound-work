// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {TurbinePauseHook} from "../src/TurbinePauseHook.sol";

contract TurbinePauseHookTest is Test {
    using PoolIdLibrary for PoolKey;

    TurbinePauseHook hook;
    address controller;
    address managerAddr;
    PoolKey key;

    function setUp() public {
        controller = makeAddr("controller");
        managerAddr = makeAddr("manager");
        hook = new TurbinePauseHookTestHarness(IPoolManager(managerAddr), controller);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
    }

    function _swap() internal {
        vm.prank(managerAddr);
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), new bytes(0));
    }

    function testActiveSwapPass() public {
        _swap();
        assertEq(hook.completedSwaps(key.toId()), 1);
    }

    function testFreezeRevert() public {
        vm.prank(controller);
        hook.setPoolFrozen(key.toId(), true);
        vm.prank(managerAddr);
        vm.expectRevert(abi.encodeWithSelector(TurbinePauseHook.PoolUnderMaintenance.selector, key.toId()));
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), new bytes(0));
    }

    function testResumePass() public {
        vm.prank(controller);
        hook.setPoolFrozen(key.toId(), true);
        vm.prank(controller);
        hook.setPoolFrozen(key.toId(), false);
        _swap();
        assertEq(hook.completedSwaps(key.toId()), 1);
    }

    function testUnauthorizedControllerRevert() public {
        vm.prank(makeAddr("other"));
        vm.expectRevert(TurbinePauseHook.NotController.selector);
        hook.setPoolFrozen(key.toId(), true);
    }
}

contract TurbinePauseHookTestHarness is TurbinePauseHook {
    constructor(IPoolManager _manager, address _controller) TurbinePauseHook(_manager, _controller) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
