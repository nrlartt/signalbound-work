// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {SolarDispatchCapHook} from "../src/SolarDispatchCapHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract SolarDispatchCapHookTest is Test {
    using PoolIdLibrary for PoolKey;

    SolarDispatchCapHook hook;
    IPoolManager manager;
    PoolKey key;
    uint256 constant CAP = 1_000_000_000_000_000_000;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new SolarDispatchCapHookTestHarness(manager, CAP);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x5678)),
            fee: 3000,
            tickSpacing: 60,
            hooks: hook
        });
    }

    function _swapParams(int256 amountSpecified) internal pure returns (IPoolManager.SwapParams memory) {
        return IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: amountSpecified,
            sqrtPriceLimitX96: 0
        });
    }

    function testUnderCapPass() public {
        vm.prank(address(manager));
        (bytes4 selector,,) = hook.beforeSwap(address(this), key, _swapParams(-500_000_000_000_000_000), "");
        assertEq(selector, hook.beforeSwap.selector);
    }

    function testExactCapPass() public {
        vm.prank(address(manager));
        (bytes4 selector,,) = hook.beforeSwap(address(this), key, _swapParams(-int256(CAP)), "");
        assertEq(selector, hook.beforeSwap.selector);
    }

    function testOverCapRevertNegative() public {
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(SolarDispatchCapHook.SwapExceedsDispatchCap.selector, CAP + 1, CAP));
        hook.beforeSwap(address(this), key, _swapParams(-int256(CAP + 1)), "");
    }

    function testOverCapRevertPositive() public {
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(SolarDispatchCapHook.SwapExceedsDispatchCap.selector, CAP + 1, CAP));
        hook.beforeSwap(address(this), key, _swapParams(int256(CAP + 1)), "");
    }
}

contract SolarDispatchCapHookTestHarness is SolarDispatchCapHook {
    constructor(IPoolManager _manager, uint256 _maxSingleSwap) SolarDispatchCapHook(_manager, _maxSingleSwap) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
