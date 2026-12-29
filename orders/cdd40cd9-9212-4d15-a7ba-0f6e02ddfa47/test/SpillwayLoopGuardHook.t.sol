// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {Test} from "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {SpillwayLoopGuardHook} from "../src/SpillwayLoopGuardHook.sol";
import {DeployScript} from "../script/Deploy.s.sol";

contract SpillwayLoopGuardHookTest is Test {
    SpillwayLoopGuardHook hook;
    IPoolManager manager;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(makeAddr("manager"));
        hook = new SpillwayLoopGuardHookTestHarness(manager);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function testSameDirectionSucceeds() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(0x1), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        vm.prank(address(manager));
        hook.beforeSwap(address(0x1), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }

    function testNextBlockSucceeds() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(0x1), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        vm.warp(block.timestamp + 12);
        vm.roll(block.number + 1);
        vm.prank(address(manager));
        hook.beforeSwap(address(0x1), key, IPoolManager.SwapParams({zeroForOne: false, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }

    function testRevertOpposite() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(0x1), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
        vm.prank(address(manager));
        vm.expectRevert(SpillwayLoopGuardHook.SameBlockReversal.selector);
        hook.beforeSwap(address(0x1), key, IPoolManager.SwapParams({zeroForOne: false, amountSpecified: -1, sqrtPriceLimitX96: 0}), "");
    }

    function testDeployScriptMinesSaltWithBeforeSwapFlag() public {
        DeployScript deployerScript = new DeployScript();
        uint160 flags = uint160(Hooks.BEFORE_SWAP_FLAG);
        bytes memory creationCode = type(SpillwayLoopGuardHook).creationCode;
        bytes memory constructorArgs = abi.encode(IPoolManager(manager));
        (bytes32 salt, address mined) = deployerScript.mineSalt(address(this), flags, creationCode, constructorArgs);
        SpillwayLoopGuardHook deployed = new SpillwayLoopGuardHook{salt: salt}(IPoolManager(manager));
        assertEq(address(deployed), mined, "deployed address mismatch");
        assertTrue((uint160(address(deployed)) & uint160(Hooks.ALL_HOOK_MASK)) == flags, "beforeSwap flag missing");
    }
}

contract SpillwayLoopGuardHookTestHarness is SpillwayLoopGuardHook {
    constructor(IPoolManager _poolManager) SpillwayLoopGuardHook(_poolManager) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
