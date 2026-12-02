// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolManager} from "@uniswap/v4-core/src/PoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {NoDonations} from "../src/NoDonations.sol";

contract NoDonationsTest is Test {
    NoDonations public hook;
    PoolManager public poolManager;
    PoolKey public key;

    function setUp() public {
        poolManager = new PoolManager(address(this));
        hook = new NoDonationsTestHarness(IPoolManager(address(poolManager)));
        key = PoolKey({
            currency0: Currency.wrap(address(0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2)),
            currency1: Currency.wrap(address(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48)),
            fee: 3000,
            tickSpacing: 100,
            hooks: IHooks(address(hook))
        });
    }

    function testPermissionBitsEqualOnlyBeforeDonate() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeDonate, "beforeDonate must be enabled");
        assertFalse(p.beforeSwap, "beforeSwap must be disabled");
        assertFalse(p.afterSwap, "afterSwap must be disabled");
        assertFalse(p.beforeInitialize, "beforeInitialize must be disabled");
        assertFalse(p.afterInitialize, "afterInitialize must be disabled");
        assertFalse(p.beforeAddLiquidity, "beforeAddLiquidity must be disabled");
        assertFalse(p.afterAddLiquidity, "afterAddLiquidity must be disabled");
        assertFalse(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be disabled");
        assertFalse(p.afterRemoveLiquidity, "afterRemoveLiquidity must be disabled");
        assertFalse(p.afterDonate, "afterDonate must be disabled");
    }

    function testDonateRevertsWithSender() public {
        address sender = address(0x1234);
        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(NoDonations.DonationsDisabled.selector, sender));
        hook.beforeDonate(sender, key, 0, 0, new bytes(0));
    }
}

contract NoDonationsTestHarness is NoDonations {
    constructor(IPoolManager poolManager) NoDonations(poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}