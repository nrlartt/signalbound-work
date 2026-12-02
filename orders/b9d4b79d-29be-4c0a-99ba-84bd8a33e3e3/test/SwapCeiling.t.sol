// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {SwapCeiling} from "../src/SwapCeiling.sol";

contract SwapCeilingTest is Test {
    IPoolManager public poolManager;
    SwapCeiling public hook;
    PoolKey public key;

    function setUp() public {
        poolManager = IPoolManager(address(0));
        hook = new SwapCeilingTestHarness(IPoolManager(address(poolManager)), 100 ether);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });
    }

    function testPermissionsBeforeSwapOnly() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeSwap, "beforeSwap must be enabled");
        assertFalse(p.afterSwap, "afterSwap must be disabled");
        assertFalse(p.beforeInitialize, "beforeInitialize must be disabled");
        assertFalse(p.afterInitialize, "afterInitialize must be disabled");
        assertFalse(p.beforeAddLiquidity, "beforeAddLiquidity must be disabled");
        assertFalse(p.afterAddLiquidity, "afterAddLiquidity must be disabled");
        assertFalse(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be disabled");
        assertFalse(p.afterRemoveLiquidity, "afterRemoveLiquidity must be disabled");
        assertFalse(p.beforeDonate, "beforeDonate must be disabled");
        assertFalse(p.afterDonate, "afterDonate must be disabled");
    }

    function testZeroCeilingReverts() public {
        vm.expectRevert(SwapCeiling.ZeroCeiling.selector);
        new SwapCeilingTestHarness(IPoolManager(address(poolManager)), 0);
    }

    function testExactInputAtCeilingSucceeds() public {
        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: int256(100 ether),
            sqrtPriceLimitX96: 0
        });
        vm.prank(address(poolManager));
        (bytes4 selector, , ) = hook.beforeSwap(address(this), key, params, new bytes(0));
        assertEq(selector, IHooks.beforeSwap.selector);
    }

    function testExactOutputAboveCeilingReverts() public {
        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: false,
            amountSpecified: int256(uint256(100 ether) + 1),
            sqrtPriceLimitX96: 0
        });
        vm.expectRevert(
            abi.encodeWithSelector(
                SwapCeiling.SwapTooBig.selector,
                uint256(100 ether) + 1,
                100 ether
            )
        );
        vm.prank(address(poolManager));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testAddLiquidityIgnoresCeiling() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertFalse(p.beforeAddLiquidity, "addLiquidity must not be permissioned");
    }
}

contract SwapCeilingTestHarness is SwapCeiling {
    constructor(IPoolManager pm, uint128 maxAmount_) SwapCeiling(pm, maxAmount_) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
