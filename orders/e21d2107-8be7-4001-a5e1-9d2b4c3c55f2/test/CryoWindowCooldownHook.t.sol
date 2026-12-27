// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {CryoWindowCooldownHook} from "../src/CryoWindowCooldownHook.sol";

contract CryoWindowCooldownHookTest is Test {
    CryoWindowCooldownHook hook;
    IPoolManager manager;
    address steward;
    address swapper;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        steward = makeAddr("steward");
        swapper = makeAddr("swapper");
        hook = new CryoWindowCooldownHookTestHarness(manager, steward, 2);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x5678)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function testFirstSwapRecordsBlock() public {
        vm.prank(address(manager));
        (bytes4 selector,,) = hook.beforeSwap(swapper, key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -1 ether,
            sqrtPriceLimitX96: 0
        }), "");
        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(hook.lastSwapBlock(key.toId(), swapper), block.number);
    }

    function testPrematureRepeatSwapReverts() public {
        vm.prank(address(manager));
        hook.beforeSwap(swapper, key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -1 ether,
            sqrtPriceLimitX96: 0
        }), "");

        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(
            CryoWindowCooldownHook.SwapCooldownActive.selector,
            swapper,
            block.number,
            block.number
        ));
        hook.beforeSwap(swapper, key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -1 ether,
            sqrtPriceLimitX96: 0
        }), "");
    }

    function testSwapAllowedAfterCooldown() public {
        vm.prank(address(manager));
        hook.beforeSwap(swapper, key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -1 ether,
            sqrtPriceLimitX96: 0
        }), "");

        vm.warp(block.timestamp + 1);
        vm.roll(block.number + 2);

        vm.prank(address(manager));
        hook.beforeSwap(swapper, key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: -1 ether,
            sqrtPriceLimitX96: 0
        }), "");
        assertEq(hook.lastSwapBlock(key.toId(), swapper), block.number);
    }

    function testStewardCanAdjustCooldown() public {
        vm.prank(steward);
        hook.setMinCooldownBlocks(5);
        assertEq(hook.minCooldownBlocks(), 5);
    }

    function testNonStewardCannotAdjustCooldown() public {
        vm.prank(swapper);
        vm.expectRevert(CryoWindowCooldownHook.NotSteward.selector);
        hook.setMinCooldownBlocks(5);
    }
}

contract CryoWindowCooldownHookTestHarness is CryoWindowCooldownHook {
    constructor(IPoolManager _poolManager, address _steward, uint256 _minCooldownBlocks) CryoWindowCooldownHook(_poolManager, _steward, _minCooldownBlocks) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
