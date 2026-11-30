// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

import "forge-std/Test.sol";
import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-core/src/types/PoolId.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import "../src/MinimumDeposit.sol";

contract MinimumDepositTest is Test {
    IPoolManager public poolManager;
    MinimumDeposit public hook;
    PoolKey public key;
    address public token0 = address(0x1000);
    address public token1 = address(0x2000);
    uint24 public fee = 3000;
    int24 public tickSpacing = 60;

    function setUp() public {
        poolManager = IPoolManager(address(0x1234));
        hook = new MinimumDepositTestHarness(poolManager, 100 ether);
        key = PoolKey({
            currency0: Currency.wrap(token0),
            currency1: Currency.wrap(token1),
            fee: fee,
            tickSpacing: tickSpacing,
            hooks: IHooks(address(hook))
        });
    }

    function testPermissionsBeforeAddLiquidityOnly() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeAddLiquidity, "beforeAddLiquidity must be enabled");
        assertFalse(p.beforeSwap, "beforeSwap must be disabled");
        assertFalse(p.afterSwap, "afterSwap must be disabled");
        assertFalse(p.beforeInitialize, "beforeInitialize must be disabled");
        assertFalse(p.afterInitialize, "afterInitialize must be disabled");
        assertFalse(p.beforeDonate, "beforeDonate must be disabled");
        assertFalse(p.afterDonate, "afterDonate must be disabled");
        assertFalse(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be disabled");
        assertFalse(p.afterRemoveLiquidity, "afterRemoveLiquidity must be disabled");
    }

    function testBelowFloorReverts() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: -887272,
            tickUpper: 887272,
            liquidityDelta: 100 ether - 1,
            salt: bytes32(0)
        });
        vm.expectRevert(abi.encodeWithSelector(MinimumDeposit.DepositTooSmall.selector, 100 ether - 1, 100 ether));
        vm.prank(address(poolManager));
        hook.beforeAddLiquidity(address(this), key, params, new bytes(0));
    }

    function testExactFloorPasses() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: -887272,
            tickUpper: 887272,
            liquidityDelta: 100 ether,
            salt: bytes32(0)
        });
        vm.prank(address(poolManager));
        bytes4 result = hook.beforeAddLiquidity(address(this), key, params, new bytes(0));
        assertEq(result, IHooks.beforeAddLiquidity.selector);
    }

    function testAboveFloorPasses() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: -887272,
            tickUpper: 887272,
            liquidityDelta: 100 ether + 1,
            salt: bytes32(0)
        });
        vm.prank(address(poolManager));
        bytes4 result = hook.beforeAddLiquidity(address(this), key, params, new bytes(0));
        assertEq(result, IHooks.beforeAddLiquidity.selector);
    }

    function testRemovalNotTouched() public {
        IPoolManager.ModifyLiquidityParams memory params = IPoolManager.ModifyLiquidityParams({
            tickLower: -887272,
            tickUpper: 887272,
            liquidityDelta: -1 ether,
            salt: bytes32(0)
        });
        vm.prank(address(poolManager));
        bytes4 result = hook.beforeAddLiquidity(address(this), key, params, new bytes(0));
        assertEq(result, IHooks.beforeAddLiquidity.selector);
    }
}

contract MinimumDepositTestHarness is MinimumDeposit {
    constructor(IPoolManager pm, uint128 _minLiquidity) MinimumDeposit(pm, _minLiquidity) {}
    function validateHookAddress(BaseHook) internal pure override {}
}