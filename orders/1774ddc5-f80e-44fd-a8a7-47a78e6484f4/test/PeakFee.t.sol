// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import "../src/PeakFee.sol";

contract PeakFeeTest is Test {
    PeakFee public hook;
    IPoolManager public poolManager;
    PoolKey key;

    function setUp() public {
        poolManager = IPoolManager(address(0x1234));
        hook = new PeakFeeTestHarness(poolManager);

        key = PoolKey({
            currency0: Currency.wrap(address(0x1111)),
            currency1: Currency.wrap(address(0x2222)),
            fee: LPFeeLibrary.DYNAMIC_FEE_FLAG,
            tickSpacing: 100,
            hooks: IHooks(address(0))
        });
    }

    function testPermissionsBeforeSwapOnly() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeSwap, "beforeSwap must be enabled");
        assertFalse(p.afterSwap, "afterSwap must be disabled");
        assertFalse(p.beforeInitialize, "beforeInitialize must be disabled");
        assertFalse(p.afterInitialize, "afterInitialize must be disabled");
        assertFalse(p.beforeDonate, "beforeDonate must be disabled");
        assertFalse(p.afterDonate, "afterDonate must be disabled");
        assertFalse(p.beforeAddLiquidity, "beforeAddLiquidity must be disabled");
        assertFalse(p.afterAddLiquidity, "afterAddLiquidity must be disabled");
        assertFalse(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be disabled");
        assertFalse(p.afterRemoveLiquidity, "afterRemoveLiquidity must be disabled");
    }

    function testPeakFeeMorning() public {
        vm.warp(block.timestamp + 8 hours + 30 minutes);
        vm.prank(address(poolManager));
        (bytes4 selector, BeforeSwapDelta delta, uint24 fee) =
            hook.beforeSwap(address(0x3333), key, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(fee, 5000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testPeakFeeAfternoon() public {
        vm.warp(block.timestamp + 17 hours);
        vm.prank(address(poolManager));
        (bytes4 selector, BeforeSwapDelta delta, uint24 fee) =
            hook.beforeSwap(address(0x3333), key, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(fee, 5000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testOffPeakFee() public {
        vm.warp(block.timestamp + 12 hours);
        vm.prank(address(poolManager));
        (bytes4 selector, BeforeSwapDelta delta, uint24 fee) =
            hook.beforeSwap(address(0x3333), key, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(fee, 500 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testBoundary0659And0700() public {
        vm.warp(block.timestamp + 6 hours + 59 minutes);
        vm.prank(address(poolManager));
        (,, uint24 feeBefore) = hook.beforeSwap(address(0x3333), key, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
        assertEq(feeBefore, 500 | LPFeeLibrary.OVERRIDE_FEE_FLAG);

        vm.warp(block.timestamp + 60);
        vm.prank(address(poolManager));
        (,, uint24 feeAfter) = hook.beforeSwap(address(0x3333), key, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
        assertEq(feeAfter, 5000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testBoundary1859And1900() public {
        vm.warp(block.timestamp + 18 hours + 59 minutes);
        vm.prank(address(poolManager));
        (,, uint24 feeBefore) = hook.beforeSwap(address(0x3333), key, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
        assertEq(feeBefore, 5000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);

        vm.warp(block.timestamp + 60);
        vm.prank(address(poolManager));
        (,, uint24 feeAfter) = hook.beforeSwap(address(0x3333), key, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
        assertEq(feeAfter, 500 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testStaticFeePoolReverted() public {
        PoolKey memory staticKey = PoolKey({
            currency0: Currency.wrap(address(0x1111)),
            currency1: Currency.wrap(address(0x2222)),
            fee: 3000,
            tickSpacing: 100,
            hooks: IHooks(address(0))
        });

        vm.prank(address(poolManager));
        vm.expectRevert(PeakFee.NotDynamic.selector);
        hook.beforeSwap(address(0x3333), staticKey, IPoolManager.SwapParams(false, 1_000_000_000, 0), bytes("0x"));
    }

    function testFeeAtMatchesSwap() public {
        uint256 peakTs = block.timestamp + 8 hours;
        uint256 offPeakTs = block.timestamp + 12 hours;

        assertEq(hook.feeAt(peakTs), 5000);
        assertEq(hook.feeAt(offPeakTs), 500);
    }
}

contract PeakFeeTestHarness is PeakFee {
    constructor(IPoolManager pm) PeakFee(pm) {}
    function validateHookAddress(BaseHook) internal pure override {}
}