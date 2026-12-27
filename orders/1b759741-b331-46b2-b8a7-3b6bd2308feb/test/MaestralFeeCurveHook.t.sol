// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";

import "forge-std/Test.sol";
import {MaestralFeeCurveHook} from "../src/MaestralFeeCurveHook.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract MaestralFeeCurveHookHarness is MaestralFeeCurveHook {
    constructor(IPoolManager manager, address steward, uint24 baseFee, uint24 maxFee, uint256 multiple)
        MaestralFeeCurveHook(manager, steward, baseFee, maxFee, multiple)
    {}

    function validateHookAddress(BaseHook) internal pure override {}
}

contract MaestralFeeCurveHookTest is Test {
    MaestralFeeCurveHookHarness hook;
    IPoolManager manager;
    address steward;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(makeAddr("poolManager"));
        steward = makeAddr("steward");
        hook = new MaestralFeeCurveHookHarness(manager, steward, 3000, 10000, 20000);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1234)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function _swap(int256 amountSpecified) internal returns (uint24 fee, uint256 ewma) {
        vm.prank(address(manager));
        (, , fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: amountSpecified,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
        (ewma, ) = hook.poolStates(bytes32(PoolId.unwrap(key.toId())));
    }

    function testPermissions() public view {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeSwap);
        assertFalse(p.afterSwap);
        assertFalse(p.beforeAddLiquidity);
        assertFalse(p.afterAddLiquidity);
    }

    function testFirstSwapInitializesEwmaAndBaseFee() public {
        (uint24 fee, uint256 ewma) = _swap(1000);
        assertEq(fee, 3000);
        assertEq(ewma, 1000);
        (uint256 stored, bool initialized) = hook.poolStates(bytes32(PoolId.unwrap(key.toId())));
        assertEq(stored, 1000);
        assertTrue(initialized);
    }

    function testSmallSecondSwapUsesBaseFee() public {
        _swap(1000);
        (uint24 fee, ) = _swap(1100);
        assertEq(fee, 3000);
    }

    function testLargeSwapStepsFeeUp() public {
        _swap(1000);
        (uint24 fee, ) = _swap(5000);
        assertGt(fee, 3000);
        assertLe(fee, 10000);
    }

    function testFeeCapsAtMaxFee() public {
        _swap(1000);
        (uint24 fee, ) = _swap(1000000);
        assertEq(fee, 10000);
    }

    function testEwmaFormula() public {
        _swap(1000);
        uint256 expected = (2000 * 2000 + 8000 * 1000) / 10000;
        _swap(2000);
        (uint256 ewma, ) = hook.poolStates(bytes32(PoolId.unwrap(key.toId())));
        assertEq(ewma, expected);
    }

    function testEvents() public {
        vm.prank(address(manager));
        vm.expectEmit(true, false, false, true);
        emit MaestralFeeCurveHook.EwmaUpdated(bytes32(PoolId.unwrap(key.toId())), 1000);
        vm.expectEmit(true, false, false, true);
        emit MaestralFeeCurveHook.FeeOverride(bytes32(PoolId.unwrap(key.toId())), 3000);
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: 1000,
            sqrtPriceLimitX96: 0
        }), new bytes(0));
    }

    function testSetParamsBySteward() public {
        vm.prank(steward);
        hook.setParams(4000, 12000, 15000);
        assertEq(hook.baseFee(), 4000);
        assertEq(hook.maxFee(), 12000);
        assertEq(hook.multiple(), 15000);
    }

    function testSetParamsRevertsForNonSteward() public {
        vm.prank(makeAddr("other"));
        vm.expectRevert(MaestralFeeCurveHook.NotSteward.selector);
        hook.setParams(4000, 12000, 15000);
    }

    function testFuzzSwapSize(uint256 size) public {
        size = bound(size, 1, 1e24);
        _swap(int256(size));
        (uint256 ewma, bool initialized) = hook.poolStates(bytes32(PoolId.unwrap(key.toId())));
        assertEq(ewma, size);
        assertTrue(initialized);
    }
}
