// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/VatSmoother.sol";

contract VatSmootherTest is Test {
    VatSmoother public smoother;
    address public probe = address(0x123);
    address public notProbe = address(0x456);
    uint32 public constant MAX_AGE = 1000;

    function setUp() public {
        smoother = new VatSmoother(probe, MAX_AGE);
    }

    function testFirstReportEqualsItself() public {
        vm.prank(probe);
        smoother.report(500);
        (uint16 value, uint256 updatedAt) = smoother.smoothedNow();
        assertEq(value, 500, "first report should equal itself");
        assertEq(updatedAt, block.timestamp, "updatedAt should be block.timestamp");
    }

    function test400Then800Gives500() public {
        vm.prank(probe);
        smoother.report(400);
        vm.warp(block.timestamp + 1);
        vm.prank(probe);
        smoother.report(800);
        (uint16 value, ) = smoother.smoothedNow();
        assertEq(value, 500, "(3*400+800)/4 should be 500");
    }

    function test800Then400Gives700() public {
        vm.prank(probe);
        smoother.report(800);
        vm.warp(block.timestamp + 1);
        vm.prank(probe);
        smoother.report(400);
        (uint16 value, ) = smoother.smoothedNow();
        assertEq(value, 700, "(3*800+400)/4 should be 700");
    }

    function testRepeatedIdenticalReadingsStayFlat() public {
        vm.prank(probe);
        smoother.report(600);
        vm.warp(block.timestamp + 1);
        vm.prank(probe);
        smoother.report(600);
        vm.warp(block.timestamp + 1);
        vm.prank(probe);
        smoother.report(600);
        (uint16 value, ) = smoother.smoothedNow();
        assertEq(value, 600, "repeated identical readings should stay flat");
    }

    function testIntegerRoundingDown() public {
        vm.prank(probe);
        smoother.report(101);
        vm.warp(block.timestamp + 1);
        vm.prank(probe);
        smoother.report(100);
        (uint16 value, ) = smoother.smoothedNow();
        assertEq(value, 100, "(3*101+100)/4 = 100.75 should round down to 100");
    }

    function testBounds99Reverts() public {
        vm.expectRevert(VatSmoother.OutOfRange.selector);
        vm.prank(probe);
        smoother.report(99);
    }

    function testBounds100() public {
        vm.prank(probe);
        smoother.report(100);
        (uint16 value, ) = smoother.smoothedNow();
        assertEq(value, 100, "100 should be valid");
    }

    function testBounds900() public {
        vm.prank(probe);
        smoother.report(900);
        (uint16 value, ) = smoother.smoothedNow();
        assertEq(value, 900, "900 should be valid");
    }

    function testBounds901Reverts() public {
        vm.expectRevert(VatSmoother.OutOfRange.selector);
        vm.prank(probe);
        smoother.report(901);
    }

    function testNotProbe() public {
        vm.expectRevert(VatSmoother.NotProbe.selector);
        vm.prank(notProbe);
        smoother.report(500);
    }

    function testStaleAfterWarp() public {
        vm.prank(probe);
        smoother.report(500);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.expectRevert(abi.encodeWithSelector(VatSmoother.Stale.selector, smoother.updatedAt()));
        smoother.smoothedNow();
    }

    function testNeverReportedOnSmoothedNow() public {
        vm.expectRevert(VatSmoother.NeverReported.selector);
        smoother.smoothedNow();
    }

    function testNeverReportedOnRawLast() public {
        vm.expectRevert(VatSmoother.NeverReported.selector);
        smoother.rawLast();
    }

    function testRawLastStillWorksWhenStale() public {
        vm.prank(probe);
        smoother.report(700);
        vm.warp(block.timestamp + MAX_AGE + 1);
        uint16 raw = smoother.rawLast();
        assertEq(raw, 700, "rawLast should return last reading even when stale");
    }

    function testInDyeRangeAt599() public {
        seedSmoothed(599);
        assertFalse(smoother.inDyeRange(), "599 should be out of dye range");
    }

    function testInDyeRangeAt600() public {
        seedSmoothed(600);
        assertTrue(smoother.inDyeRange(), "600 should be in dye range");
    }

    function testInDyeRangeAt800() public {
        seedSmoothed(800);
        assertTrue(smoother.inDyeRange(), "800 should be in dye range");
    }

    function testInDyeRangeAt801() public {
        seedSmoothed(801);
        assertFalse(smoother.inDyeRange(), "801 should be out of dye range");
    }

    function seedSmoothed(uint16 value) internal {
        vm.prank(probe);
        smoother.report(value);
    }
}
