// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/ShaftDepthOracle.sol";

contract ShaftDepthOracleTest is Test {
    ShaftDepthOracle public oracle;
    address public admin;
    address public r0;
    address public r1;
    address public r2;

    function setUp() public {
        admin = makeAddr("admin");
        r0 = makeAddr("r0");
        r1 = makeAddr("r1");
        r2 = makeAddr("r2");
        address[3] memory reps = [r0, r1, r2];
        oracle = new ShaftDepthOracle(admin, reps);
    }

    function testAverageFinalization() public {
        vm.prank(r0);
        oracle.submit(100);
        vm.prank(r1);
        oracle.submit(110);
        (uint256 d, uint256 ts) = oracle.getLatest();
        assertEq(d, 105);
        assertEq(ts, block.timestamp);
    }

    function testMedianFinalization() public {
        vm.prank(r0);
        oracle.submit(100);
        vm.prank(r1);
        oracle.submit(130);
        // difference is 30 > 20, so third reading required
        vm.prank(r2);
        oracle.submit(115);
        (uint256 d, uint256 ts) = oracle.getLatest();
        assertEq(d, 115);
        assertEq(ts, block.timestamp);
    }

    function testDuplicateSubmission() public {
        vm.prank(r0);
        oracle.submit(100);
        vm.prank(r0);
        vm.expectRevert(ShaftDepthOracle.DuplicateSubmission.selector);
        oracle.submit(101);
    }

    function testStale() public {
        vm.prank(r0);
        oracle.submit(100);
        vm.prank(r1);
        oracle.submit(100);
        vm.warp(block.timestamp + 1 days + 1);
        vm.expectRevert(ShaftDepthOracle.Stale.selector);
        oracle.getFresh();
    }

    function testCancel() public {
        vm.prank(r0);
        oracle.submit(100);
        vm.prank(admin);
        oracle.cancelRound();
        // after cancel, a new round accepts submissions
        vm.prank(r0);
        oracle.submit(200);
        vm.prank(r1);
        oracle.submit(200);
        (uint256 d, ) = oracle.getLatest();
        assertEq(d, 200);
    }

    // F1: admin may cancel an unfinished round even with zero submissions.
    function testCancelEmptyRound() public {
        vm.prank(admin);
        oracle.cancelRound();
        // round advanced; new round works normally
        vm.prank(r0);
        oracle.submit(200);
        vm.prank(r1);
        oracle.submit(200);
        (uint256 d, ) = oracle.getLatest();
        assertEq(d, 200);
        assertEq(oracle.currentRound(), 2);
    }

    function testUnauthorizedSubmit() public {
        address stranger = makeAddr("stranger");
        vm.prank(stranger);
        vm.expectRevert(ShaftDepthOracle.NotReporter.selector);
        oracle.submit(100);
    }

    function testNonAdminCannotCancel() public {
        vm.prank(r0);
        vm.expectRevert(ShaftDepthOracle.NotAdmin.selector);
        oracle.cancelRound();
    }

    function testUnsetFeed() public {
        vm.expectRevert(ShaftDepthOracle.Stale.selector);
        oracle.getFresh();
    }

    function testFreshWithinOneDay() public {
        vm.prank(r0);
        oracle.submit(100);
        vm.prank(r1);
        oracle.submit(100);
        vm.warp(block.timestamp + 1 days);
        uint256 d = oracle.getFresh();
        assertEq(d, 100);
    }
}
