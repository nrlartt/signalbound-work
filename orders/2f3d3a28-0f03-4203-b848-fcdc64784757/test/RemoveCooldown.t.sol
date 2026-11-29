// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";

import "forge-std/Test.sol";

import {RemoveCooldown} from "../src/RemoveCooldown.sol";

contract RemoveCooldownTest is Test {
    RemoveCooldown public hook;
    IPoolManager public poolManager;
    PoolKey public key;
    address public constant sender = address(0x1234);
    address public constant otherSender = address(0x5678);

    function setUp() public {
        poolManager = IPoolManager(address(0x1111));
        hook = new RemoveCooldownTestHarness(poolManager);
        key = PoolKey({
            currency0: Currency.wrap(address(0x1000)),
            currency1: Currency.wrap(address(0x2000)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0x1111))
        });
    }

    function testPermissionsAreExactlyBeforeAddAndBeforeRemove() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeAddLiquidity, "beforeAddLiquidity must be enabled");
        assertTrue(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be enabled");
        assertFalse(p.beforeInitialize, "beforeInitialize must be disabled");
        assertFalse(p.afterInitialize, "afterInitialize must be disabled");
        assertFalse(p.beforeSwap, "beforeSwap must be disabled");
        assertFalse(p.afterSwap, "afterSwap must be disabled");
    }

    function testImmediateRemoveRevertsWithReadyAt() public {
        vm.prank(address(poolManager));
        hook.beforeAddLiquidity(sender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));

        uint256 readyAt = block.timestamp + 3600;
        vm.expectRevert(abi.encodeWithSelector(RemoveCooldown.CooldownActive.selector, readyAt));
        vm.prank(address(poolManager));
        hook.beforeRemoveLiquidity(sender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));
    }

    function testRemoveAfterCooldownSucceeds() public {
        vm.prank(address(poolManager));
        hook.beforeAddLiquidity(sender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));

        vm.warp(block.timestamp + 3600);

        vm.prank(address(poolManager));
        hook.beforeRemoveLiquidity(sender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));
    }

    function testSecondAddRestartsClock() public {
        vm.prank(address(poolManager));
        hook.beforeAddLiquidity(sender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));

        vm.warp(block.timestamp + 1800);
        vm.prank(address(poolManager));
        hook.beforeAddLiquidity(sender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));

        uint256 readyAt = block.timestamp + 3600;
        vm.expectRevert(abi.encodeWithSelector(RemoveCooldown.CooldownActive.selector, readyAt));
        vm.prank(address(poolManager));
        hook.beforeRemoveLiquidity(sender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));
    }

    function testRemoveByUnrecordedSenderIsNotBlocked() public {
        vm.prank(address(poolManager));
        hook.beforeRemoveLiquidity(otherSender, key, IPoolManager.ModifyLiquidityParams({tickLower: 0, tickUpper: 0, liquidityDelta: 1, salt: bytes32(uint256(1))}), new bytes(0));
    }
}

contract RemoveCooldownTestHarness is RemoveCooldown {
    constructor(IPoolManager poolManager) RemoveCooldown(poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
