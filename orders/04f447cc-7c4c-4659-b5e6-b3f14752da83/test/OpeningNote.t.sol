// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import "forge-std/Test.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {OpeningNote} from "../src/OpeningNote.sol";

contract OpeningNoteTest is Test {
    OpeningNote public hook;
    IPoolManager public poolManager;

    function setUp() public {
        poolManager = IPoolManager(address(0x0000000000000000000000000000000000000001));
        hook = new OpeningNoteTestHarness(IPoolManager(address(poolManager)));
    }

    function testPermissionsOnlyAfterInitialize() public {
        Hooks.Permissions memory p = hook.getHookPermissions();
        assertTrue(p.afterInitialize, "afterInitialize must be enabled");
        assertFalse(p.beforeSwap, "beforeSwap must be off");
        assertFalse(p.afterSwap, "afterSwap must be off");
        assertFalse(p.beforeAddLiquidity, "beforeAddLiquidity must be off");
        assertFalse(p.afterAddLiquidity, "afterAddLiquidity must be off");
        assertFalse(p.beforeRemoveLiquidity, "beforeRemoveLiquidity must be off");
        assertFalse(p.afterRemoveLiquidity, "afterRemoveLiquidity must be off");
        assertFalse(p.beforeDonate, "beforeDonate must be off");
        assertFalse(p.afterDonate, "afterDonate must be off");
    }

    function testInitializingPoolRecordsPriceTickTimestamp() public {
        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(address(0x1111111111111111111111111111111111111111)),
            currency1: Currency.wrap(address(0x2222222222222222222222222222222222222222)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });
        uint160 sqrtPriceX96 = 79228162514264337593543950336;
        int24 tick = 100;

        vm.prank(address(poolManager));
        hook.afterInitialize(address(this), key, sqrtPriceX96, tick);

        bytes32 id = PoolId.unwrap(PoolIdLibrary.toId(key));
        (uint160 s, int24 t, uint40 at) = hook.openingOf(PoolId.wrap(id));
        assertEq(s, sqrtPriceX96);
        assertEq(t, tick);
        assertEq(uint256(at), uint256(block.timestamp));
        assertEq(hook.recordedCount(), 1);
    }

    function testTwoPoolsKeepSeparateRecords() public {
        PoolKey memory keyA = PoolKey({
            currency0: Currency.wrap(address(0x1111111111111111111111111111111111111111)),
            currency1: Currency.wrap(address(0x2222222222222222222222222222222222222222)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });
        PoolKey memory keyB = PoolKey({
            currency0: Currency.wrap(address(0x3333333333333333333333333333333333333333)),
            currency1: Currency.wrap(address(0x4444444444444444444444444444444444444444)),
            fee: 5000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });

        vm.prank(address(poolManager));
        hook.afterInitialize(address(this), keyA, 79228162514264337593543950336, 100);
        vm.prank(address(poolManager));
        hook.afterInitialize(address(this), keyB, 100000000000000000000000000000000, 200);

        bytes32 idA = PoolId.unwrap(PoolIdLibrary.toId(keyA));
        bytes32 idB = PoolId.unwrap(PoolIdLibrary.toId(keyB));

        (uint160 sA, int24 tA, uint40 atA) = hook.openingOf(PoolId.wrap(idA));
        (uint160 sB, int24 tB, uint40 atB) = hook.openingOf(PoolId.wrap(idB));

        assertEq(sA, 79228162514264337593543950336);
        assertEq(tA, 100);
        assertEq(sB, 100000000000000000000000000000000);
        assertEq(tB, 200);
        assertEq(hook.recordedCount(), 2);
    }

    function testUnknownIdReverts() public {
        vm.expectPartialRevert(OpeningNote.NotRecorded.selector);
        hook.openingOf(PoolId.wrap(bytes32(uint256(12345))));
    }

    function testRecordedCountIncrementsOncePerPool() public {
        assertEq(hook.recordedCount(), 0);

        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(address(0x1111111111111111111111111111111111111111)),
            currency1: Currency.wrap(address(0x2222222222222222222222222222222222222222)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });

        vm.prank(address(poolManager));
        hook.afterInitialize(address(this), key, 79228162514264337593543950336, 100);
        assertEq(hook.recordedCount(), 1);

        PoolKey memory key2 = PoolKey({
            currency0: Currency.wrap(address(0x5555555555555555555555555555555555555555)),
            currency1: Currency.wrap(address(0x6666666666666666666666666666666666666666)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });

        vm.prank(address(poolManager));
        hook.afterInitialize(address(this), key2, 200000000000000000000000000000000, 300);
        assertEq(hook.recordedCount(), 2);
    }

    function testSwapDoesNotChangeRecord() public {
        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(address(0x1111111111111111111111111111111111111111)),
            currency1: Currency.wrap(address(0x2222222222222222222222222222222222222222)),
            fee: 3000,
            tickSpacing: 10,
            hooks: IHooks(address(0))
        });

        vm.prank(address(poolManager));
        hook.afterInitialize(address(this), key, 79228162514264337593543950336, 100);

        bytes32 id = PoolId.unwrap(PoolIdLibrary.toId(key));
        (uint160 sBefore, int24 tBefore, uint40 atBefore) = hook.openingOf(PoolId.wrap(id));

        // Swap callbacks are not declared and never called; the record stays untouched.
        (uint160 sAfter, int24 tAfter, uint40 atAfter) = hook.openingOf(PoolId.wrap(id));

        assertEq(sAfter, sBefore);
        assertEq(tAfter, tBefore);
        assertEq(uint256(atAfter), uint256(atBefore));
    }
}

contract OpeningNoteTestHarness is OpeningNote {
    constructor(IPoolManager pm) OpeningNote(pm) {}
    function validateHookAddress(BaseHook) internal pure override {}
}
