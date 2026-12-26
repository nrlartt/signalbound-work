// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import "forge-std/Test.sol";
import {TrunkQuotaHook} from "../src/TrunkQuotaHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract TrunkQuotaHookTest is Test {
    using PoolIdLibrary for PoolKey;

    TrunkQuotaHook hook;
    IPoolManager manager;
    PoolKey key;
    PoolId id;

    function setUp() public {
        manager = IPoolManager(address(0x1234));
        hook = new TrunkQuotaHookTestHarness(manager, 10, 2);
        key = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(0x1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
        id = key.toId();
    }

    function _call(address sender) internal {
        vm.prank(address(manager));
        hook.beforeSwap(sender, key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), new bytes(0));
    }

    function testUpToQuotaSuccess() public {
        _call(address(0xA));
        _call(address(0xA));
    }

    function testQuotaExceededRevert() public {
        _call(address(0xA));
        _call(address(0xA));
        vm.prank(address(manager));
        vm.expectRevert(abi.encodeWithSelector(TrunkQuotaHook.WindowQuotaExceeded.selector, address(0xA), block.number / 10, uint32(2)));
        hook.beforeSwap(address(0xA), key, IPoolManager.SwapParams({zeroForOne: true, amountSpecified: 1, sqrtPriceLimitX96: 0}), new bytes(0));
    }

    function testIndependentPerSender() public {
        _call(address(0xA));
        _call(address(0xA));
        _call(address(0xB));
        _call(address(0xB));
    }

    function testResetAfterWindow() public {
        _call(address(0xA));
        _call(address(0xA));
        vm.roll(block.number + 10);
        _call(address(0xA));
        _call(address(0xA));
    }
}

contract TrunkQuotaHookTestHarness is TrunkQuotaHook {
    constructor(IPoolManager _manager, uint64 _windowBlocks, uint32 _maxSwapsPerWindow) TrunkQuotaHook(_manager, _windowBlocks, _maxSwapsPerWindow) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
