// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/OrreryCalibrationRegistry.sol";

contract OrreryCalibrationRegistryTest is Test {
    OrreryCalibrationRegistry public registry;

    address public chief;
    address public conservator;

    function setUp() public {
        chief = makeAddr("chief");
        conservator = makeAddr("conservator");
        vm.prank(chief);
        registry = new OrreryCalibrationRegistry();
    }

    function test_RecordCalibrationValidSession() public {
        vm.warp(1_700_000_000);
        vm.prank(conservator);
        registry.recordCalibration(3, -120, 120, 80);

        assertEq(registry.calibrationCount(), 1);
        assertEq(registry.chiefConservator(), chief);

        OrreryCalibrationRegistry.Calibration memory calibration = registry.getCalibration(0);
        assertEq(calibration.planetId, 3);
        assertEq(calibration.periodErrorPpm, -120);
        assertEq(calibration.gearRatioNum, 120);
        assertEq(calibration.gearRatioDen, 80);
        assertEq(calibration.conservator, conservator);
        assertEq(calibration.calibratedAt, 1_700_000_000);
    }

    function test_RecordCalibrationEmitsEvent() public {
        vm.warp(1_700_000_100);
        vm.expectEmit(true, true, false, true);
        emit OrreryCalibrationRegistry.CalibrationRecorded(0, 5, 4999);

        vm.prank(conservator);
        registry.recordCalibration(5, 4999, 1, 400);
    }

    function test_RevertWhenInputsAreOutOfRange() public {
        vm.prank(conservator);
        vm.expectRevert(abi.encodeWithSelector(OrreryCalibrationRegistry.InvalidPlanetId.selector, uint8(0)));
        registry.recordCalibration(0, 0, 10, 10);

        vm.prank(conservator);
        vm.expectRevert(abi.encodeWithSelector(OrreryCalibrationRegistry.InvalidPlanetId.selector, uint8(9)));
        registry.recordCalibration(9, 0, 10, 10);

        vm.prank(conservator);
        vm.expectRevert(abi.encodeWithSelector(OrreryCalibrationRegistry.InvalidPeriodError.selector, int32(-5001)));
        registry.recordCalibration(1, -5001, 10, 10);

        vm.prank(conservator);
        vm.expectRevert(abi.encodeWithSelector(OrreryCalibrationRegistry.InvalidPeriodError.selector, int32(5001)));
        registry.recordCalibration(1, 5001, 10, 10);

        vm.prank(conservator);
        vm.expectRevert(abi.encodeWithSelector(OrreryCalibrationRegistry.InvalidToothCount.selector, uint16(0)));
        registry.recordCalibration(1, 0, 0, 10);

        vm.prank(conservator);
        vm.expectRevert(abi.encodeWithSelector(OrreryCalibrationRegistry.InvalidToothCount.selector, uint16(401)));
        registry.recordCalibration(1, 0, 10, 401);
    }

    function test_LatestForPlanetLookup() public {
        assertEq(registry.latestForPlanet(1), 0);

        vm.prank(conservator);
        registry.recordCalibration(1, 10, 10, 10);

        vm.prank(conservator);
        registry.recordCalibration(2, 20, 20, 20);

        vm.prank(conservator);
        registry.recordCalibration(1, -30, 30, 30);

        assertEq(registry.calibrationCount(), 3);
        assertEq(registry.latestForPlanet(1), 3);
        assertEq(registry.latestForPlanet(2), 2);
        assertEq(registry.latestForPlanet(8), 0);

        OrreryCalibrationRegistry.Calibration memory latestPlanetOne = registry.getCalibration(
            registry.latestForPlanet(1) - 1
        );
        assertEq(latestPlanetOne.planetId, 1);
        assertEq(latestPlanetOne.periodErrorPpm, -30);
        assertEq(latestPlanetOne.gearRatioNum, 30);
        assertEq(latestPlanetOne.gearRatioDen, 30);
        assertEq(latestPlanetOne.conservator, conservator);
    }

    function test_RevertWhenCalibrationNotFound() public {
        vm.expectRevert(abi.encodeWithSelector(OrreryCalibrationRegistry.CalibrationNotFound.selector, uint256(0)));
        registry.getCalibration(0);
    }
}
