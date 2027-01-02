// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {ImmutableState} from "@uniswap/v4-periphery/src/base/ImmutableState.sol";

import {Test} from "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {LPFeeLibrary} from "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {FloorCapFeeHook} from "../src/FloorCapFeeHook.sol";

contract FloorCapFeeHookTest is Test {
    using PoolIdLibrary for PoolKey;

    IPoolManager public poolManager;
    FloorCapFeeHook public hook;
    address public owner;
    address public other;

    PoolKey public key;

    function setUp() public {
        poolManager = IPoolManager(makeAddr("poolManager"));
        owner = address(this);
        other = makeAddr("other");
        hook = new FloorCapFeeHookTestHarness(poolManager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: LPFeeLibrary.DYNAMIC_FEE_FLAG,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function testBeforeInitializeAcceptsDynamicFeePool() public {
        vm.prank(address(poolManager));
        bytes4 selector = hook.beforeInitialize(address(this), key, 0);
        assertEq(selector, IHooks.beforeInitialize.selector);
    }

    function testBeforeInitializeRejectsNonDynamicFeePool() public {
        PoolKey memory badKey = key;
        badKey.fee = 3000;
        vm.prank(address(poolManager));
        vm.expectRevert(FloorCapFeeHook.NotDynamicFeePool.selector);
        hook.beforeInitialize(address(this), badKey, 0);
    }

    function testBeforeInitializeRejectsNonPoolManager() public {
        vm.expectRevert(ImmutableState.NotPoolManager.selector);
        hook.beforeInitialize(address(this), key, 0);
    }

    function testOwnerCanSetFee() public {
        vm.prank(owner);
        hook.setPoolFee(key, 1000);
        assertEq(hook.getPoolFee(key), 1000);
    }

    function testSetFeeFloorRevert() public {
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(FloorCapFeeHook.FeeOutOfBounds.selector, uint24(499)));
        hook.setPoolFee(key, 499);
    }

    function testSetFeeCapRevert() public {
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(FloorCapFeeHook.FeeOutOfBounds.selector, uint24(5001)));
        hook.setPoolFee(key, 5001);
    }

    function testSetFeeUnauthorizedRevert() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, other));
        hook.setPoolFee(key, 1000);
    }

    function testBeforeSwapAppliesDefaultFee() public {
        vm.prank(address(poolManager));
        (bytes4 selector, , uint24 fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), "");
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(fee, 3000 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testBeforeSwapAppliesUpdatedFee() public {
        vm.prank(owner);
        hook.setPoolFee(key, 700);
        vm.prank(address(poolManager));
        (, , uint24 fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), "");
        assertEq(fee, 700 | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function testBeforeSwapEmitsFeeApplied() public {
        vm.prank(address(poolManager));
        vm.expectEmit(true, false, false, true);
        emit FloorCapFeeHook.FeeApplied(key.toId(), 3000);
        hook.beforeSwap(address(this), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), "");
    }
}

contract FloorCapFeeHookTestHarness is FloorCapFeeHook {
    constructor(IPoolManager poolManager) FloorCapFeeHook(poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
