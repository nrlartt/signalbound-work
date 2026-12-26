// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import "forge-std/Test.sol";
import {PolarWindowHook} from "../src/PolarWindowHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract PolarWindowHookTest is Test {
    using PoolIdLibrary for PoolKey;

    IPoolManager manager;
    PolarWindowHook hook;
    address governor;
    PoolKey key;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        governor = makeAddr("governor");
        hook = new PolarWindowHookTestHarness(manager, governor, true);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0xabc)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
    }

    function _swapParams(bool zeroForOne) internal pure returns (IPoolManager.SwapParams memory) {
        return IPoolManager.SwapParams({
            zeroForOne: zeroForOne,
            amountSpecified: -1e18,
            sqrtPriceLimitX96: 0
        });
    }

    function testZeroForOnePass() public {
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, _swapParams(true), "");
        assertEq(hook.gatedSwaps(key.toId()), 1);
    }

    function testReverseRevertWhenLocked() public {
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(PolarWindowHook.ReverseSwapBlocked.selector, key.toId(), address(this)));
        hook.beforeSwap(address(this), key, _swapParams(false), "");
    }

    function testReversePassAfterUnlock() public {
        vm.prank(governor);
        hook.setDirectionLock(false);
        vm.prank(address(manager));
        hook.beforeSwap(address(this), key, _swapParams(false), "");
        assertEq(hook.gatedSwaps(key.toId()), 1);
    }

    function testUnauthorizedGovernorRevert() public {
        vm.prank(address(0xbeef));
        vm.expectRevert(PolarWindowHook.NotGovernor.selector);
        hook.setDirectionLock(false);
    }
}

contract PolarWindowHookTestHarness is PolarWindowHook {
    constructor(IPoolManager _manager, address _governor, bool _zeroForOneOnly) PolarWindowHook(_manager, _governor, _zeroForOneOnly) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
