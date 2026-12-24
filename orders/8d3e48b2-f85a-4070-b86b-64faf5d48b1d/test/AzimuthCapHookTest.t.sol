// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/types/PoolId.sol";
import "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import "../src/AzimuthCapHook.sol";

contract AzimuthCapHookTest is Test {
    IPoolManager public poolManager;
    AzimuthCapHook public hook;
    PoolKey public key;
    PoolId public id;

    uint64 constant EPOCH_LEN = 60;
    uint256 constant EPOCH_CAP = 100 ether;

    function setUp() public {
        poolManager = IPoolManager(address(0));
        hook = new AzimuthCapHookTestHarness(poolManager, EPOCH_LEN, EPOCH_CAP);

        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });
        id = PoolIdLibrary.toId(key);
    }

    function testInCapAccumulationAcrossMultipleSwaps() public {
        vm.prank(address(poolManager));
        (bytes4 selector, BeforeSwapDelta delta, uint24 fee) = hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -30 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(BeforeSwapDeltaLibrary.getSpecifiedDelta(delta), 0);
        assertEq(BeforeSwapDeltaLibrary.getUnspecifiedDelta(delta), 0);
        assertEq(fee, 0);
        assertEq(hook.epochVolume(id, uint256(block.timestamp) / EPOCH_LEN), 30 ether);

        vm.prank(address(poolManager));
        hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: false, amountSpecified: 40 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );
        assertEq(hook.epochVolume(id, uint256(block.timestamp) / EPOCH_LEN), 70 ether);

        vm.prank(address(poolManager));
        hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -20 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );
        assertEq(hook.epochVolume(id, uint256(block.timestamp) / EPOCH_LEN), 90 ether);
    }

    function testExactCapAcceptance() public {
        uint256 epoch = uint256(block.timestamp) / EPOCH_LEN;
        vm.prank(address(poolManager));
        hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -100 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );
        assertEq(hook.epochVolume(id, epoch), 100 ether);
    }

    function testOverCapRevert() public {
        uint256 epoch = uint256(block.timestamp) / EPOCH_LEN;
        vm.prank(address(poolManager));
        hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -60 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );

        vm.expectRevert(abi.encodeWithSelector(AzimuthCapHook.EpochCapExceeded.selector, epoch, 60 ether, 50 ether, 100 ether));
        vm.prank(address(poolManager));
        hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -50 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );
    }

    function testAutomaticResetAfterWarpingIntoNextEpoch() public {
        uint256 epoch = uint256(block.timestamp) / EPOCH_LEN;
        vm.prank(address(poolManager));
        hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -100 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );
        assertEq(hook.epochVolume(id, epoch), 100 ether);

        vm.warp(block.timestamp + EPOCH_LEN + 1);
        uint256 nextEpoch = uint256(block.timestamp) / EPOCH_LEN;
        assertEq(nextEpoch, epoch + 1);
        assertEq(hook.epochVolume(id, nextEpoch), 0);

        vm.prank(address(poolManager));
        hook.beforeSwap(
            address(0),
            key,
            IPoolManager.SwapParams({zeroForOne: false, amountSpecified: 25 ether, sqrtPriceLimitX96: 0}),
            new bytes(0)
        );
        assertEq(hook.epochVolume(id, nextEpoch), 25 ether);
        assertEq(hook.epochVolume(id, epoch), 100 ether);
    }
}

contract AzimuthCapHookTestHarness is AzimuthCapHook {
    constructor(IPoolManager _manager, uint64 _epochLen, uint256 _epochCap) AzimuthCapHook(_manager, _epochLen, _epochCap) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
