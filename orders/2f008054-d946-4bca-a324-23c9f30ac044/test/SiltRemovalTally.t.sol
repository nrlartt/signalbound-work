// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SiltRemovalTally.sol";

contract SiltRemovalTallyTest is Test {
    SiltRemovalTally internal tally;
    address internal surveyor;
    address internal clerk;
    address internal outsider;

    function setUp() public {
        surveyor = address(this);
        clerk = makeAddr("clerk");
        outsider = makeAddr("outsider");
        tally = new SiltRemovalTally();
        tally.authorizeClerk(clerk);
    }

    function testSurveyorIsDeployer() public {
        assertEq(tally.surveyor(), address(this));
    }

    function testAuthorizeClerk() public {
        address newClerk = makeAddr("newClerk");
        tally.authorizeClerk(newClerk);
        assertTrue(tally.isClerk(newClerk));
    }

    function testOnlySurveyorCanAuthorize() public {
        vm.prank(outsider);
        vm.expectRevert(SiltRemovalTally.NotSurveyor.selector);
        tally.authorizeClerk(outsider);
    }

    function testRecordClearance() public {
        vm.prank(clerk);
        uint256 id = tally.recordClearance(7, 12, 150);
        assertEq(id, 0);
        SiltRemovalTally.Clearance memory c = tally.getClearance(0);
        assertEq(c.segment, 7);
        assertEq(c.cubicMetres, 12);
        assertEq(c.bedDepthCm, 150);
        assertEq(c.clerk, clerk);
        assertEq(c.time, block.timestamp);
        assertEq(tally.segmentTotal(7), 12);
        assertEq(tally.clearanceCount(), 1);
    }

    function testOnlyClerkCanRecord() public {
        vm.prank(outsider);
        vm.expectRevert(SiltRemovalTally.NotClerk.selector);
        tally.recordClearance(1, 1, 1);
    }

    function testInvalidSegmentReverts() public {
        vm.prank(clerk);
        vm.expectRevert(SiltRemovalTally.InvalidSegment.selector);
        tally.recordClearance(0, 1, 1);

        vm.prank(clerk);
        vm.expectRevert(SiltRemovalTally.InvalidSegment.selector);
        tally.recordClearance(41, 1, 1);
    }

    function testZeroAmountReverts() public {
        vm.prank(clerk);
        vm.expectRevert(SiltRemovalTally.ZeroAmount.selector);
        tally.recordClearance(1, 0, 1);
    }

    function testZeroDepthReverts() public {
        vm.prank(clerk);
        vm.expectRevert(SiltRemovalTally.ZeroDepth.selector);
        tally.recordClearance(1, 1, 0);
    }

    function testSegmentTotalsAccumulate() public {
        vm.startPrank(clerk);
        tally.recordClearance(3, 10, 100);
        tally.recordClearance(3, 5, 120);
        tally.recordClearance(4, 7, 90);
        vm.stopPrank();

        assertEq(tally.segmentTotal(3), 15);
        assertEq(tally.segmentTotal(4), 7);
    }

    function testAnnotateClearance() public {
        vm.prank(clerk);
        tally.recordClearance(1, 2, 3);

        vm.prank(clerk);
        tally.annotateClearance(0, "initial pass");

        SiltRemovalTally.Clearance memory c = tally.getClearance(0);
        assertEq(c.annotation, "initial pass");
    }

    function testOnlyClerkCanAnnotate() public {
        vm.prank(clerk);
        tally.recordClearance(1, 2, 3);

        vm.prank(outsider);
        vm.expectRevert(SiltRemovalTally.NotClerk.selector);
        tally.annotateClearance(0, "not allowed");
    }

    function testUnknownClearanceReverts() public {
        vm.prank(clerk);
        vm.expectRevert(SiltRemovalTally.UnknownClearance.selector);
        tally.annotateClearance(99, "missing");
    }

    function testTenDeepestBeds() public {
        vm.startPrank(clerk);
        tally.recordClearance(1, 1, 100);
        tally.recordClearance(2, 1, 300);
        tally.recordClearance(3, 1, 200);
        tally.recordClearance(4, 1, 300);
        vm.stopPrank();

        SiltRemovalTally.Clearance[10] memory deepest = tally.tenDeepestBeds();
        assertEq(deepest[0].bedDepthCm, 300);
        assertEq(deepest[1].bedDepthCm, 300);
        assertEq(deepest[2].bedDepthCm, 200);
        assertEq(deepest[3].bedDepthCm, 100);
        assertEq(deepest[4].segment, 0);
    }

    function testTenDeepestBedsIncludesLateDeepBed() public {
        vm.startPrank(clerk);
        for (uint256 i = 0; i < 12; i++) {
            tally.recordClearance(1, 1, 100 + i);
        }
        tally.recordClearance(2, 1, 999);
        vm.stopPrank();

        SiltRemovalTally.Clearance[10] memory deepest = tally.tenDeepestBeds();
        assertEq(deepest[0].bedDepthCm, 999);
        assertEq(deepest[0].segment, 2);
    }

    function testRevokedClerkCannotRecord() public {
        tally.revokeClerk(clerk);
        vm.prank(clerk);
        vm.expectRevert(SiltRemovalTally.NotClerk.selector);
        tally.recordClearance(1, 1, 1);
    }
}
