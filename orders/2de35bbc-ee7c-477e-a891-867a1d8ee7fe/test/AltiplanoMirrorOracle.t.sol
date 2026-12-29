// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/AltiplanoMirrorOracle.sol";

contract AltiplanoMirrorOracleTest is Test {
    AltiplanoMirrorOracle oracle;
    address curator = address(1);

    function setUp() public {
        oracle = new AltiplanoMirrorOracle(curator, 1 hours, 5);
        vm.startPrank(curator);
        for (uint256 i = 2; i <= 7; i++) oracle.setStation(address(uint160(i)), true);
        vm.stopPrank();
    }

    function _reportAll(uint256 film, uint256 albedo) internal {
        for (uint256 i = 2; i <= 7; i++) {
            vm.prank(address(uint160(i)));
            oracle.submit(film, albedo, block.timestamp);
        }
    }

    function testNotCurator() public {
        vm.prank(address(99));
        vm.expectRevert(AltiplanoMirrorOracle.NotCurator.selector);
        oracle.setStation(address(2), false);
    }

    function testUnauthorizedWrite() public {
        vm.prank(address(99));
        vm.expectRevert(AltiplanoMirrorOracle.StationNotAllowed.selector);
        oracle.submit(1, 1, block.timestamp);
    }

    function testInvalidRange() public {
        vm.prank(address(2));
        vm.expectRevert(AltiplanoMirrorOracle.InvalidRange.selector);
        oracle.submit(1001, 1, block.timestamp);

        vm.prank(address(2));
        vm.expectRevert(AltiplanoMirrorOracle.InvalidRange.selector);
        oracle.submit(1, 1001, block.timestamp);

        vm.prank(address(2));
        vm.expectRevert(AltiplanoMirrorOracle.InvalidRange.selector);
        oracle.submit(1, 1, block.timestamp + 1);
    }

    function testUnsetFeed() public {
        vm.expectRevert(AltiplanoMirrorOracle.InsufficientFreshStations.selector);
        oracle.medianFilm();

        vm.expectRevert(AltiplanoMirrorOracle.InsufficientFreshStations.selector);
        oracle.medianAlbedo();

        vm.expectRevert(AltiplanoMirrorOracle.InsufficientFreshStations.selector);
        oracle.read();
    }

    function testStaleRead() public {
        _reportAll(1, 1);
        vm.warp(block.timestamp + 2 hours);
        vm.expectRevert(AltiplanoMirrorOracle.InsufficientFreshStations.selector);
        oracle.read();
    }

    function testSetStationMaintainsArray() public {
        assertEq(oracle.stations(0), address(2));
        vm.prank(curator);
        oracle.setStation(address(2), false);
        assertEq(oracle.stations(0), address(7));
        assertFalse(oracle.allowedStations(address(2)));
    }

    function testMedianValues() public {
        _reportAll(3, 30);
        assertEq(oracle.medianFilm(), 3);
        assertEq(oracle.medianAlbedo(), 30);
        (uint256 film, uint256 albedo) = oracle.read();
        assertEq(film, 3);
        assertEq(albedo, 30);
    }

    function testMirrorOnsetOnlyOnCrossing() public {
        _reportAll(1, 1);

        for (uint256 i = 2; i <= 4; i++) {
            vm.prank(address(uint160(i)));
            oracle.submit(6, 1, block.timestamp);
        }

        vm.expectEmit(true, true, false, true);
        emit AltiplanoMirrorOracle.MirrorOnset(6, block.timestamp);
        vm.prank(address(5));
        oracle.submit(6, 1, block.timestamp);

        vm.recordLogs();
        _reportAll(6, 1);
        assertEq(vm.getRecordedLogs().length, 6);
    }

    function testReadExplicitStaleRefusal() public {
        _reportAll(1, 1);
        vm.warp(block.timestamp + 2 hours);
        vm.expectRevert(AltiplanoMirrorOracle.InsufficientFreshStations.selector);
        oracle.read();
    }
}
