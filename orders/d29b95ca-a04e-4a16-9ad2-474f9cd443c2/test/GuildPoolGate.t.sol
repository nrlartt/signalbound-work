// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {GuildPoolGate} from "../src/GuildPoolGate.sol";

contract GuildPoolGateTest is Test {
    IPoolManager public poolManager;
    GuildPoolGate public hook;

    PoolKey public validKey;
    PoolKey public invalidKey;

    function setUp() public {
        poolManager = IPoolManager(address(0x1234567890123456789012345678901234567890));
        hook = new GuildPoolGateTestHarness(IPoolManager(address(poolManager)));

        validKey = PoolKey({
            currency0: Currency.wrap(address(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48)),
            currency1: Currency.wrap(address(0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });

        invalidKey = PoolKey({
            currency0: Currency.wrap(address(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48)),
            currency1: Currency.wrap(address(0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2)),
            fee: 20000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });
    }

    function testBeforeInitializeAcceptsFeeAtCap() public {
        vm.prank(address(poolManager));
        bytes4 selector = hook.beforeInitialize(address(this), validKey, 0);

        assertEq(selector, IHooks.beforeInitialize.selector);
        assertEq(hook.approvedPools(), 1);
        address creator = hook.initializedBy(PoolIdLibrary.toId(validKey));
        assertEq(creator, address(this));
        assertEq(hook.feeOf(PoolIdLibrary.toId(validKey)), 3000);
    }

    function testBeforeInitializeRejectsFeeAboveCap() public {
        vm.expectRevert(abi.encodeWithSelector(GuildPoolGate.FeeTooHigh.selector, 20000));

        vm.prank(address(poolManager));
        hook.beforeInitialize(address(this), invalidKey, 0);
    }

    function testGetHookPermissionsOnlyBeforeInitialize() public {
        Hooks.Permissions memory p = hook.getHookPermissions();

        assertTrue(p.beforeInitialize);
        assertFalse(p.beforeSwap);
        assertFalse(p.afterSwap);
        assertFalse(p.beforeAddLiquidity);
        assertFalse(p.afterAddLiquidity);
        assertFalse(p.beforeRemoveLiquidity);
        assertFalse(p.afterRemoveLiquidity);
        assertFalse(p.beforeDonate);
        assertFalse(p.afterDonate);
    }
}

contract GuildPoolGateTestHarness is GuildPoolGate {
    constructor(IPoolManager manager) GuildPoolGate(manager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}