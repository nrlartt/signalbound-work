// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PwvTrimmedOracle.sol";

contract PwvTrimmedOracleTest is Test {
    PwvTrimmedOracle public oracle;
    address[5] public stations;
    uint64 public constant MAX_AGE = 3600;

    address public station0 = address(0x1111);
    address public station1 = address(0x2222);
    address public station2 = address(0x3333);
    address public station3 = address(0x4444);
    address public station4 = address(0x5555);

    function setUp() public {
        stations = [station0, station1, station2, station3, station4];
        oracle = new PwvTrimmedOracle(stations, MAX_AGE);
    }

    function testConstructorRejectsZeroStation() public {
        address[5] memory bad = [address(0), station1, station2, station3, station4];
        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.ZeroStation.selector));
        new PwvTrimmedOracle(bad, MAX_AGE);
    }

    function testConstructorRejectsDuplicateStation() public {
        address[5] memory bad = [station0, station0, station2, station3, station4];
        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.DuplicateStation.selector));
        new PwvTrimmedOracle(bad, MAX_AGE);
    }

    function testConstructorRejectsInvalidMaxAge() public {
        address[5] memory bad = [station0, station1, station2, station3, station4];
        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.InvalidMaxAge.selector));
        new PwvTrimmedOracle(bad, 29);
    }

    function testConstructorRejectsMaxAgeTooLarge() public {
        address[5] memory bad = [station0, station1, station2, station3, station4];
        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.InvalidMaxAge.selector));
        new PwvTrimmedOracle(bad, 7201);
    }

    function testSubmitPwvByUnauthorizedStationReverts() public {
        vm.prank(address(0x9999));
        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.UnauthorizedStation.selector));
        oracle.submitPwv(1000);
    }

    function testSubmitPwvBelowRangeReverts() public {
        vm.prank(station0);
        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.InvalidPwv.selector));
        oracle.submitPwv(49);
    }

    function testSubmitPwvAboveRangeReverts() public {
        vm.prank(station0);
        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.InvalidPwv.selector));
        oracle.submitPwv(25001);
    }

    function testSubmitPwvStoresReadingAndEmitsEvent() public {
        uint64 now = uint64(block.timestamp);
        vm.prank(station0);
        vm.expectEmit(true, true, false, true);
        emit PwvTrimmedOracle.PwvSubmitted(station0, 1200, now);
        oracle.submitPwv(1200);

        (uint32 microns, uint64 ts) = (oracle.pwvReadings(station0), oracle.readingTimestamps(station0));
        assertEq(microns, 1200, "microns not stored");
        assertEq(ts, now, "timestamp not stored");
    }

    function testTrimmedMeanFiveStations() public {
        uint64 now = uint64(block.timestamp);
        vm.prank(station0); oracle.submitPwv(1000);
        vm.prank(station1); oracle.submitPwv(2000);
        vm.prank(station2); oracle.submitPwv(3000);
        vm.prank(station3); oracle.submitPwv(4000);
        vm.prank(station4); oracle.submitPwv(5000);

        (uint32 mean, uint64 oldest) = oracle.trimmedMeanPwv();
        assertEq(mean, 3000, "trimmed mean should be middle value");
        assertEq(oldest, now, "oldest timestamp should match");
    }

    function testTrimmedMeanSuppressesOutliers() public {
        vm.prank(station0); oracle.submitPwv(100);
        vm.prank(station1); oracle.submitPwv(20000);
        vm.prank(station2); oracle.submitPwv(1000);
        vm.prank(station3); oracle.submitPwv(1100);
        vm.prank(station4); oracle.submitPwv(1200);

        // Sorted: 100, 1000, 1100, 1200, 20000 -> drop 100 and 20000, mean of 1000,1100,1200 = 1100
        (uint32 mean, ) = oracle.trimmedMeanPwv();
        assertEq(mean, 1100, "outliers should be suppressed");
    }

    function testTrimmedMeanFourStationsFallback() public {
        vm.prank(station0); oracle.submitPwv(1000);
        vm.prank(station1); oracle.submitPwv(2000);
        vm.prank(station2); oracle.submitPwv(3000);
        vm.prank(station3); oracle.submitPwv(4000);
        // station4 has not submitted -> stale

        (uint32 mean, uint64 oldest) = oracle.trimmedMeanPwv();
        // Sorted: 1000, 2000, 3000, 4000 -> drop 1000 and 4000, mean of 2000,3000 = 2500
        assertEq(mean, 2500, "4-station trimmed mean");
        assertEq(oldest, block.timestamp, "oldest timestamp");
    }

    function testTrimmedMeanRevertsWithThreeFreshStations() public {
        vm.prank(station0); oracle.submitPwv(1000);
        vm.prank(station1); oracle.submitPwv(2000);
        vm.prank(station2); oracle.submitPwv(3000);
        // stations 3 and 4 have no readings

        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.InsufficientFreshStations.selector));
        oracle.trimmedMeanPwv();
    }

    function testTrimmedMeanRevertsWhenStationGoesStale() public {
        vm.prank(station0); oracle.submitPwv(1000);
        vm.prank(station1); oracle.submitPwv(2000);
        vm.prank(station2); oracle.submitPwv(3000);
        vm.prank(station3); oracle.submitPwv(4000);
        vm.prank(station4); oracle.submitPwv(5000);

        vm.warp(block.timestamp + MAX_AGE + 1);

        vm.expectRevert(abi.encodeWithSelector(PwvTrimmedOracle.InsufficientFreshStations.selector));
        oracle.trimmedMeanPwv();
    }

    function testTrimmedMeanOldestTimestampAmongFresh() public {
        vm.prank(station0); oracle.submitPwv(1000);
        vm.warp(block.timestamp + 100);
        vm.prank(station1); oracle.submitPwv(2000);
        vm.warp(block.timestamp + 100);
        vm.prank(station2); oracle.submitPwv(3000);
        vm.warp(block.timestamp + 100);
        vm.prank(station3); oracle.submitPwv(4000);
        vm.warp(block.timestamp + 100);
        vm.prank(station4); oracle.submitPwv(5000);

        (, uint64 oldest) = oracle.trimmedMeanPwv();
        // station0 submitted first, so its timestamp is the oldest
        assertEq(oldest, oracle.readingTimestamps(station0), "oldest should be station0's ts");
    }

    function testBoundaryMicronsAccepted() public {
        vm.prank(station0);
        oracle.submitPwv(50);
        assertEq(oracle.pwvReadings(station0), 50);

        vm.prank(station1);
        oracle.submitPwv(25000);
        assertEq(oracle.pwvReadings(station1), 25000);
    }
}
