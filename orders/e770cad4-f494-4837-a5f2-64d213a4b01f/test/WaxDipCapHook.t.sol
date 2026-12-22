// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/types/PoolId.sol";
import "@uniswap/v4-core/src/types/Currency.sol";
import "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import "../src/WaxDipCapHook.sol";

contract WaxDipCapHookTest is Test {
    IPoolManager public poolManager;
    WaxDipCapHook public hook;
    address public constant MANAGER = address(0x1234);

    PoolKey public KEY;

    uint256 public constant MAX_SWAP_WEI = 1e18;

    function setUp() public {
        poolManager = IPoolManager(MANAGER);
        KEY = PoolKey({
            currency0: Currency.wrap(address(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48)),
            currency1: Currency.wrap(address(0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });
        hook = new WaxDipCapHookTestHarness(IPoolManager(MANAGER), MAX_SWAP_WEI);
    }

    function testBelowCapPassesAndIncrements() public {
        uint256 before = hook.cappedChecks(PoolIdLibrary.toId(KEY));

        vm.prank(MANAGER);
        (bytes4 selector, , ) = hook.beforeSwap(
            address(0x1),
            KEY,
            IPoolManager.SwapParams({
                zeroForOne: true,
                amountSpecified: int256(-500_000_000_000_000_000),
                sqrtPriceLimitX96: 0
            }),
            new bytes(0)
        );

        assertEq(selector, IHooks.beforeSwap.selector, "F1: selector must be IHooks.beforeSwap.selector");
        assertEq(hook.cappedChecks(PoolIdLibrary.toId(KEY)), before + 1);
    }

    function testAtCapPassesAndEmits() public {
        vm.expectEmit(true, true, false, true);
        emit WaxDipCapHook.CapCleared(PoolIdLibrary.toId(KEY), MAX_SWAP_WEI);

        vm.prank(MANAGER);
        hook.beforeSwap(
            address(0x1),
            KEY,
            IPoolManager.SwapParams({
                zeroForOne: true,
                amountSpecified: int256(1e18),
                sqrtPriceLimitX96: 0
            }),
            new bytes(0)
        );
    }

    function testAboveCapReverts() public {
        vm.expectRevert(abi.encodeWithSelector(WaxDipCapHook.SwapExceedsCap.selector, 2e18, 1e18));

        vm.prank(MANAGER);
        hook.beforeSwap(
            address(0x1),
            KEY,
            IPoolManager.SwapParams({
                zeroForOne: true,
                amountSpecified: int256(-2e18),
                sqrtPriceLimitX96: 0
            }),
            new bytes(0)
        );
    }
}

contract WaxDipCapHookTestHarness is WaxDipCapHook {
    constructor(IPoolManager _manager, uint256 _maxSwapWei) WaxDipCapHook(_manager, _maxSwapWei) {}
    function validateHookAddress(BaseHook) internal pure override {}
}