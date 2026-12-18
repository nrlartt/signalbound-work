// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {LoomExitGate} from "../src/LoomExitGate.sol";

contract LoomExitGateTest is Test {
    IPoolManager public poolManager;
    LoomExitGate public hook;
    PoolKey public poolKey;
    uint256 public constant MAX_REMOVAL = 1_000_000e18;

    function setUp() public {
        poolManager = IPoolManager(address(0x0000000000000000000000000000000000000001));
        hook = new LoomExitGateTestHarness(poolManager, MAX_REMOVAL);
        poolKey = PoolKey({
            currency0: Currency.wrap(address(0x0000000000000000000000000000000000000002)),
            currency1: Currency.wrap(address(0x0000000000000000000000000000000000000003)),
            fee: 3000,
            tickSpacing: 100,
            hooks: IHooks(address(hook))
        });
    }

    function testWithinCapSucceeds() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: -887272,
            tickUpper: 887272,
            liquidityDelta: -500_000e18,
            salt: bytes32(0)
        });
        vm.prank(address(poolManager));
        bytes4 result = hook.beforeRemoveLiquidity(address(0x1234), poolKey, params, new bytes(0));
        assertEq(result, hook.beforeRemoveLiquidity.selector);
    }

    function testAboveCapReverts() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: -887272,
            tickUpper: 887272,
            liquidityDelta: -2_000_000e18,
            salt: bytes32(0)
        });
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(LoomExitGate.RemovalTooLarge.selector, 2_000_000e18, MAX_REMOVAL));
        hook.beforeRemoveLiquidity(address(0x1234), poolKey, params, new bytes(0));
    }

    function testWouldAllowMatches() public {
        assertTrue(hook.wouldAllow(-500_000e18));
        assertFalse(hook.wouldAllow(-2_000_000e18));
        assertTrue(hook.wouldAllow(0));
        assertTrue(hook.wouldAllow(100e18));
    }

    function testPermissionsOnlyBeforeRemoveLiquidity() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeRemoveLiquidity);
        assertFalse(p.beforeSwap);
        assertFalse(p.afterSwap);
        assertFalse(p.beforeInitialize);
        assertFalse(p.afterInitialize);
        assertFalse(p.beforeAddLiquidity);
        assertFalse(p.afterAddLiquidity);
        assertFalse(p.beforeDonate);
        assertFalse(p.afterDonate);
    }
}

contract LoomExitGateTestHarness is LoomExitGate {
    constructor(IPoolManager manager, uint256 maxRemoval_) LoomExitGate(manager, maxRemoval_) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
