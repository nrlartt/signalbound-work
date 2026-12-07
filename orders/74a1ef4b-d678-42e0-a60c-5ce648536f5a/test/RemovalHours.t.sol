// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {RemovalHours} from "../src/RemovalHours.sol";
import "forge-std/Test.sol";

contract RemovalHoursTest is Test {
    IPoolManager public poolManager;
    RemovalHours public hook;

    function setUp() public {
        poolManager = IPoolManager(address(0xE03A1074c86CFeDd5C142C4F04F1a1536e203543));
        hook = new RemovalHoursTestHarness(poolManager, 6, 18);
    }

    function testPermissionsOnlyBeforeRemoveLiquidity() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be enabled");
        assertFalse(p.beforeSwap, "beforeSwap must be disabled");
        assertFalse(p.afterSwap, "afterSwap must be disabled");
        assertFalse(p.beforeDonate, "beforeDonate must be disabled");
        assertFalse(p.afterDonate, "afterDonate must be disabled");
        assertFalse(p.beforeInitialize, "beforeInitialize must be disabled");
        assertFalse(p.afterInitialize, "afterInitialize must be disabled");
        assertFalse(p.beforeAddLiquidity, "beforeAddLiquidity must be disabled");
        assertFalse(p.afterAddLiquidity, "afterAddLiquidity must be disabled");
        assertFalse(p.afterRemoveLiquidity, "afterRemoveLiquidity must be disabled");
    }

    function testConstructorRejectsBadHours() public {
        vm.expectRevert(RemovalHours.BadHours.selector);
        new RemovalHoursTestHarness(poolManager, 18, 6);
    }

    function testConstructorRejectsCloseHour24() public {
        vm.expectRevert(RemovalHours.BadHours.selector);
        new RemovalHoursTestHarness(poolManager, 6, 24);
    }

    function testRemoveAt0600Succeeds() public {
        vm.warp(6 * 3600);
        vm.prank(address(poolManager));
        assertEq(
            hook.beforeRemoveLiquidity(
                address(0),
                PoolKey({
                    currency0: Currency.wrap(address(0)),
                    currency1: Currency.wrap(address(0)),
                    fee: 500,
                    tickSpacing: 0,
                    hooks: IHooks(address(0))
                }),
                IPoolManager.ModifyLiquidityParams({
                    tickLower: int24(0),
                    tickUpper: int24(0),
                    liquidityDelta: int128(0),
                    salt: bytes32(0)
                }),
                new bytes(0)
            ),
            IHooks.beforeRemoveLiquidity.selector
        );
    }

    function testRemoveAt1759Succeeds() public {
        vm.warp(17 * 3600 + 59 * 60);
        vm.prank(address(poolManager));
        assertEq(
            hook.beforeRemoveLiquidity(
                address(0),
                PoolKey({
                    currency0: Currency.wrap(address(0)),
                    currency1: Currency.wrap(address(0)),
                    fee: 500,
                    tickSpacing: 0,
                    hooks: IHooks(address(0))
                }),
                IPoolManager.ModifyLiquidityParams({
                    tickLower: int24(0),
                    tickUpper: int24(0),
                    liquidityDelta: int128(0),
                    salt: bytes32(0)
                }),
                new bytes(0)
            ),
            IHooks.beforeRemoveLiquidity.selector
        );
    }

    function testRemoveAt0559Reverts() public {
        vm.warp(5 * 3600 + 59 * 60);
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(RemovalHours.Closed.selector, 5));
        hook.beforeRemoveLiquidity(
            address(0),
            PoolKey({
                currency0: Currency.wrap(address(0)),
                currency1: Currency.wrap(address(0)),
                fee: 500,
                tickSpacing: 0,
                hooks: IHooks(address(0))
            }),
            IPoolManager.ModifyLiquidityParams({
                tickLower: int24(0),
                tickUpper: int24(0),
                liquidityDelta: int128(0),
                salt: bytes32(0)
            }),
            new bytes(0)
        );
    }

    function testRemoveAt1800Reverts() public {
        vm.warp(18 * 3600);
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(RemovalHours.Closed.selector, 18));
        hook.beforeRemoveLiquidity(
            address(0),
            PoolKey({
                currency0: Currency.wrap(address(0)),
                currency1: Currency.wrap(address(0)),
                fee: 500,
                tickSpacing: 0,
                hooks: IHooks(address(0))
            }),
            IPoolManager.ModifyLiquidityParams({
                tickLower: int24(0),
                tickUpper: int24(0),
                liquidityDelta: int128(0),
                salt: bytes32(0)
            }),
            new bytes(0)
        );
    }

    function testAddLiquidityAt0300Works() public {
        vm.warp(3 * 3600);
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertFalse(p.beforeAddLiquidity, "adding liquidity at 03:00 is not affected by the hook");
    }

    function testSwapAt2300Works() public {
        vm.warp(23 * 3600);
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertFalse(p.beforeSwap, "a swap at 23:00 is not affected by the hook");
    }

    function testIsOpenAtBoundaries() public {
        assertTrue(hook.isOpenAt(6 * 3600), "06:00 open");
        assertTrue(hook.isOpenAt(17 * 3600 + 59 * 60 + 59), "17:59:59 open");
        assertFalse(hook.isOpenAt(5 * 3600 + 59 * 60 + 59), "05:59:59 closed");
        assertFalse(hook.isOpenAt(18 * 3600), "18:00 closed");
    }
}

contract RemovalHoursTestHarness is RemovalHours {
    constructor(IPoolManager manager, uint8 _openHour, uint8 _closeHour) RemovalHours(manager, _openHour, _closeHour) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
