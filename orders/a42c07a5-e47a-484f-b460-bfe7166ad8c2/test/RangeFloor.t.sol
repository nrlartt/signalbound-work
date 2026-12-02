// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

import "forge-std/Test.sol";
import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import "../src/RangeFloor.sol";

contract RangeFloorTest is Test {
    RangeFloor public hook;
    IPoolManager public poolManager;
    PoolKey public key;

    function setUp() public {
        poolManager = IPoolManager(0xE03A1074c86CFeDd5C142C4F04F1a1536e203543);
        hook = new RangeFloorTestHarness(poolManager, 10);
        key = PoolKey({
            currency0: Currency.wrap(address(0x1)),
            currency1: Currency.wrap(address(0x2)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(hook))
        });
    }

    function testRevertBadWidthOnConstruction() public {
        vm.expectRevert(RangeFloor.BadWidth.selector);
        new RangeFloorTestHarness(poolManager, 0);
    }

    function testWidthAtMinimumAccepted() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: 0,
            tickUpper: 10,
            liquidityDelta: 1e18,
            salt: bytes32(0)
        });
        vm.prank(address(poolManager));
        assertEq(hook.beforeAddLiquidity(address(this), key, params, new bytes(0)), IHooks.beforeAddLiquidity.selector);
    }

    function testWidthBelowMinimumReverted() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: 0,
            tickUpper: 9,
            liquidityDelta: 1e18,
            salt: bytes32(0)
        });
        vm.expectRevert(abi.encodeWithSelector(RangeFloor.RangeTooNarrow.selector, 9, 10));
        vm.prank(address(poolManager));
        hook.beforeAddLiquidity(address(this), key, params, new bytes(0));
    }

    function testWideRangeAccepted() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: -100,
            tickUpper: 100,
            liquidityDelta: 1e18,
            salt: bytes32(0)
        });
        vm.prank(address(poolManager));
        assertEq(hook.beforeAddLiquidity(address(this), key, params, new bytes(0)), IHooks.beforeAddLiquidity.selector);
    }

    function testPermissionsBeforeAddLiquidityOnly() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeAddLiquidity);
        assertFalse(p.afterAddLiquidity);
        assertFalse(p.beforeRemoveLiquidity);
        assertFalse(p.afterRemoveLiquidity);
        assertFalse(p.beforeSwap);
        assertFalse(p.afterSwap);
        assertFalse(p.beforeDonate);
        assertFalse(p.afterDonate);
        assertFalse(p.beforeInitialize);
        assertFalse(p.afterInitialize);
    }
}

contract RangeFloorTestHarness is RangeFloor {
    constructor(IPoolManager manager, int24 _minTickWidth) RangeFloor(manager, _minTickWidth) {}
    function validateHookAddress(BaseHook) internal pure override {}
}