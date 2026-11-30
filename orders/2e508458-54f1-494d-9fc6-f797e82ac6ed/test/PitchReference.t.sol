// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PitchReference.sol";

contract PitchReferenceTest is Test {
    PitchReference public pitch;
    address public director = address(0x123);
    address public other = address(0x456);
    address public objector1 = address(0x789);
    address public objector2 = address(0xabc);
    address public objector3 = address(0xdef);
    uint32 public constant DELAY = 60;
    uint32 public constant INITIAL = 440000;

    function setUp() public {
        pitch = new PitchReference(director, DELAY, INITIAL);
    }

    function testInitialValue() public {
        (uint32 value, uint32 setAt) = pitch.current();
        assertEq(value, INITIAL, "initial value");
        assertEq(setAt, uint32(block.timestamp), "initial setAt");
        (uint32 pendingValueLocal, uint32 pendingReadyAtLocal) = pitch.pending();
        assertEq(pendingValueLocal, 0, "no pending value");
        assertEq(pendingReadyAtLocal, 0, "no pending readyAt");
    }

    function testNotDirector() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(PitchReference.NotDirector.selector));
        pitch.propose(442000);
    }

    function testOutOfBandLow() public {
        vm.prank(director);
        vm.expectRevert(abi.encodeWithSelector(PitchReference.OutOfBand.selector, 415000, 466000, 414999));
        pitch.propose(414999);
    }

    function testOutOfBandHigh() public {
        vm.prank(director);
        vm.expectRevert(abi.encodeWithSelector(PitchReference.OutOfBand.selector, 415000, 466000, 466001));
        pitch.propose(466001);
    }

    function testBandEdgesAccepted() public {
        vm.prank(director);
        pitch.propose(415000);
        vm.warp(block.timestamp + uint32(DELAY) + 1);
        pitch.confirm();
        (uint32 value, ) = pitch.current();
        assertEq(value, 415000, "low edge accepted");

        vm.prank(director);
        pitch.propose(466000);
        vm.warp(block.timestamp + uint32(DELAY) + 1);
        pitch.confirm();
        (value, ) = pitch.current();
        assertEq(value, 466000, "high edge accepted");
    }

    function testProposeAndConfirmAfterWarp() public {
        vm.prank(director);
        pitch.propose(442000);
        (uint32 pendingValueLocal, uint32 readyAtLocal) = pitch.pending();
        assertEq(pendingValueLocal, 442000, "pending value");
        assertEq(readyAtLocal, uint32(block.timestamp + DELAY), "readyAt");

        vm.expectRevert(abi.encodeWithSelector(PitchReference.NotReady.selector, readyAtLocal));
        pitch.confirm();

        vm.warp(block.timestamp + uint32(DELAY) + 1);
        pitch.confirm();
        (uint32 value, uint32 setAt) = pitch.current();
        assertEq(value, 442000, "confirmed value");
        assertEq(setAt, uint32(block.timestamp), "setAt after warp");
        (uint32 pendingValueLocal2, uint32 readyAtLocal2) = pitch.pending();
        assertEq(pendingValueLocal2, 0, "pending cleared");
        assertEq(readyAtLocal2, 0, "readyAt cleared");
    }

    function testThreeObjectionsCancel() public {
        vm.prank(director);
        pitch.propose(442000);

        vm.prank(objector1);
        pitch.register(objector1);
        vm.prank(objector1);
        pitch.object();

        vm.prank(objector2);
        pitch.register(objector2);
        vm.prank(objector2);
        pitch.object();

        vm.prank(objector3);
        pitch.register(objector3);
        vm.prank(objector3);
        pitch.object();

        (uint32 pendingValueLocal, uint32 pendingReadyAtLocal) = pitch.pending();
        assertEq(pendingValueLocal, 0, "cancelled pending value");
        assertEq(pendingReadyAtLocal, 0, "cancelled pending readyAt");

        vm.expectRevert(abi.encodeWithSelector(PitchReference.NothingPending.selector));
        pitch.confirm();
    }

    function testTwoObjectionsDoNotCancel() public {
        vm.prank(director);
        pitch.propose(442000);

        vm.prank(objector1);
        pitch.register(objector1);
        vm.prank(objector1);
        pitch.object();

        vm.prank(objector2);
        pitch.register(objector2);
        vm.prank(objector2);
        pitch.object();

        (uint32 pendingValueLocal, ) = pitch.pending();
        assertEq(pendingValueLocal, 442000, "still pending after two objections");
    }

    function testDuplicateObjectionCountsOnce() public {
        vm.prank(director);
        pitch.propose(442000);

        vm.prank(objector1);
        pitch.register(objector1);
        vm.prank(objector1);
        pitch.object();

        vm.prank(objector1);
        pitch.object();

        (uint32 pendingValueLocal, ) = pitch.pending();
        assertEq(pendingValueLocal, 442000, "duplicate objection does not cancel");
    }

    function testConfirmNothingPending() public {
        vm.expectRevert(abi.encodeWithSelector(PitchReference.NothingPending.selector));
        pitch.confirm();
    }

    function testObjectNothingPending() public {
        vm.expectRevert(abi.encodeWithSelector(PitchReference.NothingPending.selector));
        pitch.object();
    }

    function testObjectAfterCancellationRevertsNothingPending() public {
        vm.prank(director);
        pitch.propose(442000);

        vm.prank(objector1);
        pitch.register(objector1);
        vm.prank(objector1);
        pitch.object();

        vm.prank(objector2);
        pitch.register(objector2);
        vm.prank(objector2);
        pitch.object();

        vm.prank(objector3);
        pitch.register(objector3);
        vm.prank(objector3);
        pitch.object();

        vm.prank(objector1);
        vm.expectRevert(abi.encodeWithSelector(PitchReference.NothingPending.selector));
        pitch.object();
    }

    function testUnregisteredObjectorRevertsNotRegistered() public {
        vm.prank(director);
        pitch.propose(442000);

        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(PitchReference.NotRegistered.selector));
        pitch.object();
    }

    function testRegisteredObjectorAfterCancellationRevertsNothingPending() public {
        vm.prank(director);
        pitch.propose(442000);

        vm.prank(objector1);
        pitch.register(objector1);
        vm.prank(objector1);
        pitch.object();

        vm.prank(objector2);
        pitch.register(objector2);
        vm.prank(objector2);
        pitch.object();

        vm.prank(objector3);
        pitch.register(objector3);
        vm.prank(objector3);
        pitch.object();

        vm.prank(objector1);
        vm.expectRevert(abi.encodeWithSelector(PitchReference.NothingPending.selector));
        pitch.object();
    }
}