// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

import {ThermalSlippageGate} from "../src/ThermalSlippageGate.sol";

contract ThermalSlippageGateTest is Test {
    IPoolManager public poolManager;
    ThermalSlippageGate public hook;

    address public constant MANAGER = address(0xE03A1074c86CFeDd5C142C4F04F1a1536e203543);
    uint160 public constant MIN_SQRT = 4295128740;
    uint160 public constant MAX_SQRT = 1461446703485210103287273052203988822378723970340;

    PoolKey public key;
    bytes32 public poolId;

    function setUp() public {
        poolManager = IPoolManager(MANAGER);
        hook = new ThermalSlippageGateTestHarness(poolManager, MIN_SQRT, MAX_SQRT);

        key = PoolKey({
            currency0: Currency.wrap(address(0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2)),
            currency1: Currency.wrap(address(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });
        poolId = PoolId.unwrap(PoolIdLibrary.toId(key));
    }

    function testRevertBelowMin() public {
        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: int256(1_000_000_000_000_000_000),
            sqrtPriceLimitX96: MIN_SQRT - 1
        });

        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(ThermalSlippageGate.PriceLimitOutOfBand.selector, MIN_SQRT - 1, MIN_SQRT, MAX_SQRT));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testRevertAboveMax() public {
        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: int256(1_000_000_000_000_000_000),
            sqrtPriceLimitX96: MAX_SQRT + 1
        });

        vm.prank(address(poolManager));
        vm.expectRevert(abi.encodeWithSelector(ThermalSlippageGate.PriceLimitOutOfBand.selector, MAX_SQRT + 1, MIN_SQRT, MAX_SQRT));
        hook.beforeSwap(address(this), key, params, new bytes(0));
    }

    function testInBandSuccess() public {
        IPoolManager.SwapParams memory params = IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: int256(1_000_000_000_000_000_000),
            sqrtPriceLimitX96: (MIN_SQRT + MAX_SQRT) / 2
        });

        vm.prank(address(poolManager));
        vm.expectEmit();
        emit ThermalSlippageGate.BandAccepted(poolId, params.sqrtPriceLimitX96);

        (bytes4 selector, BeforeSwapDelta delta, uint24 fee) = hook.beforeSwap(address(this), key, params, new bytes(0));

        assertEq(selector, IHooks.beforeSwap.selector);
        assertEq(BeforeSwapDeltaLibrary.getSpecifiedDelta(delta), 0);
        assertEq(BeforeSwapDeltaLibrary.getUnspecifiedDelta(delta), 0);
        assertEq(fee, 0);
        assertEq(hook.guardedSwaps(poolId), 1);
    }

    function testPermissions() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.beforeSwap);
        assertFalse(p.afterSwap);
        assertFalse(p.beforeInitialize);
        assertFalse(p.afterInitialize);
        assertFalse(p.beforeAddLiquidity);
        assertFalse(p.afterAddLiquidity);
        assertFalse(p.beforeRemoveLiquidity);
        assertFalse(p.afterRemoveLiquidity);
        assertFalse(p.beforeDonate);
        assertFalse(p.afterDonate);
    }
}

contract ThermalSlippageGateTestHarness is ThermalSlippageGate {
    constructor(IPoolManager _manager, uint160 _minSqrtPriceX96, uint160 _maxSqrtPriceX96) ThermalSlippageGate(_manager, _minSqrtPriceX96, _maxSqrtPriceX96) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
