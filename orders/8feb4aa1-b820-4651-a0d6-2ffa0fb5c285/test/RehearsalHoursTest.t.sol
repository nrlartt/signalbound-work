// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {RehearsalHours} from "../src/RehearsalHours.sol";

contract RehearsalHoursTest is Test {
    IPoolManager public poolManager;
    RehearsalHours public hook;

    PoolKey public key;
    IPoolManager.SwapParams public params;

    function setUp() public {
        poolManager = IPoolManager(0xE03A1074c86CFeDd5C142C4F04F1a1536e203543);

        key = PoolKey({
            currency0: Currency.wrap(address(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48)),
            currency1: Currency.wrap(address(0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });

        params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: 1_000_000,
            sqrtPriceLimitX96: 1
        });
    }

    function testPermissionsBeforeSwapOnly() public {
        hook = new RehearsalHoursTestHarness(poolManager, 9, 17);
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeSwap, "beforeSwap must be enabled");
        assertFalse(p.afterSwap, "afterSwap must be disabled");
        assertFalse(p.beforeDonate, "beforeDonate must be disabled");
        assertFalse(p.afterDonate, "afterDonate must be disabled");
        assertFalse(p.beforeInitialize, "beforeInitialize must be disabled");
        assertFalse(p.afterInitialize, "afterInitialize must be disabled");
        assertFalse(p.beforeAddLiquidity, "beforeAddLiquidity must be disabled");
        assertFalse(p.afterAddLiquidity, "afterAddLiquidity must be disabled");
        assertFalse(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be disabled");
        assertFalse(p.afterRemoveLiquidity, "afterRemoveLiquidity must be disabled");
    }

    function testWindow9To17Passes() public {
        hook = new RehearsalHoursTestHarness(poolManager, 9, 17);

        vm.warp(9 * 3600);
        vm.prank(address(poolManager));
        hook.beforeSwap(address(this), key, params, new bytes(0));

        vm.warp(16 * 3600 + 59 * 60);
        vm.prank(address(poolManager));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testWindow9To17RejectsAt17() public {
        hook = new RehearsalHoursTestHarness(poolManager, 9, 17);

        vm.warp(17 * 3600);
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(RehearsalHours.OutsideHours.selector, 17, 9, 17));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testWindow9To17RejectsAt859() public {
        hook = new RehearsalHoursTestHarness(poolManager, 9, 17);

        vm.warp(8 * 3600 + 59 * 60);
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(RehearsalHours.OutsideHours.selector, 8, 9, 17));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testWindow22To6Passes() public {
        hook = new RehearsalHoursTestHarness(poolManager, 22, 6);

        vm.warp(23 * 3600 + 30 * 60);
        vm.prank(address(poolManager));
        hook.beforeSwap(address(this), key, params, new bytes(0));

        vm.warp(5 * 3600 + 59 * 60);
        vm.prank(address(poolManager));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testWindow22To6RejectsAt6() public {
        hook = new RehearsalHoursTestHarness(poolManager, 22, 6);

        vm.warp(6 * 3600);
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(RehearsalHours.OutsideHours.selector, 6, 22, 6));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testWindow22To6RejectsAt2159() public {
        hook = new RehearsalHoursTestHarness(poolManager, 22, 6);

        vm.warp(21 * 3600 + 59 * 60);
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(RehearsalHours.OutsideHours.selector, 21, 22, 6));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }
}

contract RehearsalHoursTestHarness is RehearsalHours {
    constructor(IPoolManager manager, uint8 _openHour, uint8 _closeHour) RehearsalHours(manager, _openHour, _closeHour) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
