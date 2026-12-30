// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CloudChamberLog.sol";

contract CloudChamberLogTest is Test {
    CloudChamberLog public chamberLog;
    address public supervisor;
    address public demonstrator;
    address public other;

    function setUp() public {
        supervisor = address(this);
        demonstrator = makeAddr("demonstrator");
        other = makeAddr("other");
        chamberLog = new CloudChamberLog();
        chamberLog.authorizeDemonstrator(demonstrator);
    }

    function testAuthorizeAndRemoveDemonstrator() public {
        address demo2 = makeAddr("demo2");
        chamberLog.authorizeDemonstrator(demo2);
        assertTrue(chamberLog.isDemonstrator(demo2));
        chamberLog.removeDemonstrator(demo2);
        assertFalse(chamberLog.isDemonstrator(demo2));
    }

    function testOnlySupervisorManagesDemonstrators() public {
        vm.prank(other);
        vm.expectRevert(CloudChamberLog.NotLabSupervisor.selector);
        chamberLog.authorizeDemonstrator(other);

        vm.prank(other);
        vm.expectRevert(CloudChamberLog.NotLabSupervisor.selector);
        chamberLog.removeDemonstrator(demonstrator);
    }

    function testRecordObservation() public {
        vm.prank(demonstrator);
        uint256 id = chamberLog.recordObservation(1, 1, 10, -5);
        assertEq(id, 0);
        assertEq(chamberLog.totalObservations(), 1);
        CloudChamberLog.Observation memory obs = chamberLog.getObservation(0);
        assertEq(obs.sessionNumber, 1);
        assertEq(obs.particleType, 1);
        assertEq(obs.trackLengthMm, 10);
        assertEq(obs.curvatureCode, -5);
        assertEq(obs.demonstrator, demonstrator);
        assertFalse(obs.misidentified);
        assertEq(chamberLog.sessionObservationCount(1), 1);
        uint256[4] memory counts = chamberLog.countsByParticleType();
        assertEq(counts[0], 1);
        assertEq(counts[1], 0);
        assertEq(counts[2], 0);
        assertEq(counts[3], 0);
    }

    function testOnlyDemonstratorRecords() public {
        vm.prank(other);
        vm.expectRevert(CloudChamberLog.NotDemonstrator.selector);
        chamberLog.recordObservation(1, 1, 10, 0);
    }

    function testValidation() public {
        vm.startPrank(demonstrator);
        vm.expectRevert(CloudChamberLog.ZeroSessionNumber.selector);
        chamberLog.recordObservation(0, 1, 10, 0);

        vm.expectRevert(CloudChamberLog.InvalidParticleType.selector);
        chamberLog.recordObservation(1, 0, 10, 0);

        vm.expectRevert(CloudChamberLog.InvalidParticleType.selector);
        chamberLog.recordObservation(1, 5, 10, 0);

        vm.expectRevert(CloudChamberLog.InvalidTrackLength.selector);
        chamberLog.recordObservation(1, 1, 0, 0);

        vm.expectRevert(CloudChamberLog.InvalidTrackLength.selector);
        chamberLog.recordObservation(1, 1, 301, 0);

        vm.expectRevert(CloudChamberLog.InvalidCurvatureCode.selector);
        chamberLog.recordObservation(1, 1, 10, 101);

        vm.expectRevert(CloudChamberLog.InvalidCurvatureCode.selector);
        chamberLog.recordObservation(1, 1, 10, -101);
        vm.stopPrank();
    }

    function testSessionCap() public {
        vm.startPrank(demonstrator);
        for (uint256 i = 0; i < 50; i++) {
            chamberLog.recordObservation(7, 2, 5, 0);
        }
        assertEq(chamberLog.sessionObservationCount(7), 50);
        vm.expectRevert(CloudChamberLog.SessionFull.selector);
        chamberLog.recordObservation(7, 2, 5, 0);
        vm.stopPrank();

        vm.prank(demonstrator);
        chamberLog.recordObservation(8, 2, 5, 0);
        assertEq(chamberLog.sessionObservationCount(8), 1);
    }

    function testFlagMisidentification() public {
        vm.prank(demonstrator);
        chamberLog.recordObservation(1, 3, 20, 10);
        chamberLog.markMisidentification(0);
        CloudChamberLog.Observation memory obs = chamberLog.getObservation(0);
        assertTrue(obs.misidentified);
        assertEq(obs.sessionNumber, 1);
        assertEq(obs.particleType, 3);
        assertEq(obs.trackLengthMm, 20);
        assertEq(obs.curvatureCode, 10);
    }

    function testOnlySupervisorFlags() public {
        vm.prank(demonstrator);
        chamberLog.recordObservation(1, 3, 20, 10);
        vm.prank(other);
        vm.expectRevert(CloudChamberLog.NotLabSupervisor.selector);
        chamberLog.markMisidentification(0);
    }

    function testObservationNotFound() public {
        vm.expectRevert(CloudChamberLog.ObservationNotFound.selector);
        chamberLog.getObservation(0);

        vm.expectRevert(CloudChamberLog.ObservationNotFound.selector);
        chamberLog.markMisidentification(0);
    }
}
