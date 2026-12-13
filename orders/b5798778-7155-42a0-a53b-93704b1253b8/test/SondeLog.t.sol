// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {SondeLog} from "../src/SondeLog.sol";

contract SondeLogTest is Test {
    SondeLog private sonde;
    address private alice;
    address private bob;
    address private outsider;

    uint64 private constant START = 1_750_000_000;
    bytes6 private constant SERIAL_A = "SN0001";
    bytes6 private constant SERIAL_B = "SN0002";
    bytes6 private constant SERIAL_C = "SN0003";
    bytes6 private constant SERIAL_D = "SN0004";

    function setUp() public {
        vm.warp(START);
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        outsider = makeAddr("outsider");
        sonde = new SondeLog();
        sonde.addLauncher(alice);
        sonde.addLauncher(bob);
    }

    function _launch(address actor, bytes6 serial, uint16 grams) private returns (uint256 id) {
        vm.prank(actor);
        id = sonde.launch(serial, grams);
    }

    function _burst(address actor, uint256 id, uint32 altitude, int16 temperature) private {
        vm.prank(actor);
        sonde.burst(id, altitude, temperature);
    }

    function _lost(address actor, uint256 id) private {
        vm.prank(actor);
        sonde.lost(id);
    }

    function _assertLaunchData(
        uint256 id,
        bytes6 expectedSerial,
        address expectedLauncher,
        uint16 expectedGrams,
        uint64 expectedTime
    ) private view {
        (bytes6 serial, address launcher, uint16 grams, , uint64 launchedAt, , , ) = sonde.flightOf(id);
        assertEq(bytes32(serial), bytes32(expectedSerial));
        assertEq(launcher, expectedLauncher);
        assertEq(uint256(grams), uint256(expectedGrams));
        assertEq(uint256(launchedAt), uint256(expectedTime));
    }

    function _assertObservations(
        uint256 id,
        uint8 expectedState,
        uint64 expectedBurstAt,
        uint32 expectedAltitude,
        int16 expectedTemperature
    ) private view {
        (, , , uint8 state, , uint64 burstAt, uint32 altitude, int16 minTemp) = sonde.flightOf(id);
        assertEq(uint256(state), uint256(expectedState));
        assertEq(uint256(burstAt), uint256(expectedBurstAt));
        assertEq(uint256(altitude), uint256(expectedAltitude));
        assertEq(int256(minTemp), int256(expectedTemperature));
    }

    function _assertCounts(uint256 total, uint256 airborne, uint256 highest) private view {
        assertEq(sonde.flightCount(), total);
        assertEq(sonde.airborneCount(), airborne);
        assertEq(sonde.highestFlight(), highest);
    }

    function _expectInvalidFlight(uint256 id) private {
        vm.expectRevert(SondeLog.NotAirborne.selector);
        sonde.flightOf(id);

        vm.startPrank(alice);
        vm.expectRevert(SondeLog.NotAirborne.selector);
        sonde.burst(id, 20000, -500);
        vm.expectRevert(SondeLog.NotAirborne.selector);
        sonde.lost(id);
        vm.stopPrank();
    }

    function _expectFinalized(uint256 id) private {
        vm.startPrank(bob);
        vm.expectRevert(SondeLog.NotAirborne.selector);
        sonde.burst(id, 45000, -800);
        vm.expectRevert(SondeLog.NotAirborne.selector);
        sonde.lost(id);
        vm.stopPrank();
    }

    function _expectSerialUsed(address actor, bytes6 serial) private {
        vm.prank(actor);
        vm.expectRevert(SondeLog.SerialUsed.selector);
        sonde.launch(serial, 1200);
    }

    function testConstructorAssignsActualDeployerAndStartsEmpty() public {
        address deployer = makeAddr("deployer");
        vm.prank(deployer);
        SondeLog fresh = new SondeLog();

        assertEq(fresh.forecaster(), deployer);
        assertFalse(fresh.launchers(deployer));
        assertFalse(fresh.launchers(alice));
        assertEq(fresh.flightCount(), 0);
        assertEq(fresh.airborneCount(), 0);
        assertEq(fresh.highestFlight(), 0);
        assertEq(fresh.flightsBy(alice).length, 0);

        vm.expectRevert(SondeLog.NotForecaster.selector);
        fresh.addLauncher(alice);
        vm.prank(deployer);
        fresh.addLauncher(alice);
        assertTrue(fresh.launchers(alice));
    }

    function testForecasterAddsAndRemovesLauncherWithEvents() public {
        assertEq(sonde.forecaster(), address(this));
        assertFalse(sonde.launchers(outsider));

        vm.expectEmit(true, false, false, true, address(sonde));
        emit SondeLog.LauncherAdded(outsider);
        sonde.addLauncher(outsider);
        assertTrue(sonde.launchers(outsider));

        uint256 id = _launch(outsider, SERIAL_A, 900);
        assertEq(id, 1);

        vm.expectEmit(true, false, false, true, address(sonde));
        emit SondeLog.LauncherRemoved(outsider);
        sonde.removeLauncher(outsider);
        assertFalse(sonde.launchers(outsider));
        assertTrue(sonde.launchers(alice));
        assertTrue(sonde.launchers(bob));
        assertEq(sonde.forecaster(), address(this));
    }

    function testRepeatedRoleChangesAreIdempotent() public {
        sonde.addLauncher(alice);
        assertTrue(sonde.launchers(alice));
        sonde.removeLauncher(alice);
        sonde.removeLauncher(alice);
        assertFalse(sonde.launchers(alice));
        sonde.addLauncher(alice);
        assertTrue(sonde.launchers(alice));
        assertEq(_launch(alice, SERIAL_A, 500), 1);
    }

    function testRevertNonForecasterCannotAddLauncher() public {
        vm.prank(outsider);
        vm.expectRevert(SondeLog.NotForecaster.selector);
        sonde.addLauncher(outsider);

        vm.prank(alice);
        vm.expectRevert(SondeLog.NotForecaster.selector);
        sonde.addLauncher(outsider);
        assertFalse(sonde.launchers(outsider));
    }

    function testRevertNonForecasterCannotRemoveLauncher() public {
        vm.prank(outsider);
        vm.expectRevert(SondeLog.NotForecaster.selector);
        sonde.removeLauncher(alice);

        vm.prank(bob);
        vm.expectRevert(SondeLog.NotForecaster.selector);
        sonde.removeLauncher(alice);
        assertTrue(sonde.launchers(alice));
        assertEq(_launch(alice, SERIAL_A, 1000), 1);
    }

    function testRevertUnauthorizedLaunchDoesNotReserveSerial() public {
        vm.prank(outsider);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.launch(SERIAL_A, 1000);
        _assertCounts(0, 0, 0);
        assertEq(sonde.flightsBy(outsider).length, 0);
        assertEq(_launch(alice, SERIAL_A, 1000), 1);
    }

    function testRevertForecasterRequiresLauncherAuthorization() public {
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.launch(SERIAL_A, 1000);

        uint256 id = _launch(alice, SERIAL_A, 1000);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.burst(id, 20000, -400);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.lost(id);

        sonde.addLauncher(address(this));
        sonde.burst(id, 20000, -400);
        _assertCounts(1, 0, id);
    }

    function testRevertUnauthorizedBurstAndLostPreserveFlight() public {
        uint256 id = _launch(alice, SERIAL_A, 1000);
        vm.warp(START + 1 hours);
        vm.startPrank(outsider);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.burst(id, 20000, -400);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.lost(id);
        vm.stopPrank();

        _assertLaunchData(id, SERIAL_A, alice, 1000, START);
        _assertObservations(id, 0, 0, 0, 0);
        _assertCounts(1, 1, 0);
    }

    function testRevocationBlocksAllOperationsAndPreservesHistory() public {
        uint256 id = _launch(alice, SERIAL_A, 1200);
        sonde.removeLauncher(alice);
        vm.startPrank(alice);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.launch(SERIAL_B, 1200);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.burst(id, 30000, -650);
        vm.expectRevert(SondeLog.NotLauncher.selector);
        sonde.lost(id);
        vm.stopPrank();

        uint256[] memory history = sonde.flightsBy(alice);
        assertEq(history.length, 1);
        assertEq(history[0], id);
        _assertCounts(1, 1, 0);
        _assertObservations(id, 0, 0, 0, 0);

        sonde.addLauncher(alice);
        _burst(alice, id, 30000, -650);
        assertEq(_launch(alice, SERIAL_B, 1200), 2);
        _assertCounts(2, 1, id);
        assertEq(sonde.flightsBy(alice).length, 2);
    }

    function testLaunchEventSequentialIdsAndIndependentTimestamps() public {
        vm.expectEmit(true, false, false, true, address(sonde));
        emit SondeLog.Launched(1, SERIAL_A);
        vm.prank(alice);
        uint256 first = sonde.launch(SERIAL_A, 100);
        assertEq(first, 1);
        _assertLaunchData(first, SERIAL_A, alice, 100, START);
        _assertObservations(first, 0, 0, 0, 0);
        _assertCounts(1, 1, 0);

        vm.warp(START + 15 minutes);
        vm.expectEmit(true, false, false, true, address(sonde));
        emit SondeLog.Launched(2, SERIAL_B);
        vm.prank(bob);
        uint256 second = sonde.launch(SERIAL_B, 3000);
        assertEq(second, 2);
        _assertLaunchData(second, SERIAL_B, bob, 3000, START + 15 minutes);
        _assertObservations(second, 0, 0, 0, 0);
        _assertLaunchData(first, SERIAL_A, alice, 100, START);
        _assertCounts(2, 2, 0);
    }

    function testRevertBadBalloonBelowAndAboveInclusiveLimits() public {
        vm.startPrank(alice);
        vm.expectRevert(SondeLog.BadBalloon.selector);
        sonde.launch(SERIAL_A, 99);
        vm.expectRevert(SondeLog.BadBalloon.selector);
        sonde.launch(SERIAL_A, 3001);
        vm.expectRevert(SondeLog.BadBalloon.selector);
        sonde.launch(SERIAL_A, 0);
        vm.expectRevert(SondeLog.BadBalloon.selector);
        sonde.launch(SERIAL_A, type(uint16).max);
        vm.stopPrank();

        _assertCounts(0, 0, 0);
        assertEq(sonde.flightsBy(alice).length, 0);
        assertEq(_launch(alice, SERIAL_A, 100), 1);
        assertEq(_launch(alice, SERIAL_B, 3000), 2);
        _assertCounts(2, 2, 0);
    }

    function testRevertSerialReuseWhileAirborneAndAfterBurst() public {
        uint256 id = _launch(alice, SERIAL_A, 1000);
        _expectSerialUsed(alice, SERIAL_A);
        _expectSerialUsed(bob, SERIAL_A);
        _assertCounts(1, 1, 0);

        vm.warp(START + 2 hours);
        _burst(alice, id, 31000, -550);
        _expectSerialUsed(alice, SERIAL_A);
        _expectSerialUsed(bob, SERIAL_A);
        _assertCounts(1, 0, id);
        _assertLaunchData(id, SERIAL_A, alice, 1000, START);
        _assertObservations(id, 1, START + 2 hours, 31000, -550);
        assertEq(sonde.flightsBy(alice).length, 1);
        assertEq(sonde.flightsBy(bob).length, 0);
        assertEq(_launch(bob, SERIAL_B, 1100), 2);
    }

    function testRevertSerialReuseAfterLossAndLauncherRemoval() public {
        uint256 id = _launch(alice, SERIAL_A, 800);
        _lost(alice, id);
        _expectSerialUsed(alice, SERIAL_A);
        sonde.removeLauncher(alice);
        _expectSerialUsed(bob, SERIAL_A);
        _assertCounts(1, 0, 0);
        _assertObservations(id, 2, 0, 0, 0);
    }

    function testZeroSerialCanBeUsedExactlyOnce() public {
        bytes6 serial = bytes6(0);
        uint256 id = _launch(alice, serial, 500);
        _assertLaunchData(id, serial, alice, 500, START);
        _expectSerialUsed(bob, serial);
        _lost(alice, id);
        _expectSerialUsed(alice, serial);
        _assertCounts(1, 0, 0);
    }

    function testBurstEventStoresObservationsAndPreservesLaunchData() public {
        uint256 id = _launch(alice, SERIAL_A, 1350);
        vm.warp(START + 3 hours);
        vm.expectEmit(true, false, false, true, address(sonde));
        emit SondeLog.Burst(id, 32567);
        vm.prank(alice);
        sonde.burst(id, 32567, -723);

        _assertLaunchData(id, SERIAL_A, alice, 1350, START);
        _assertObservations(id, 1, START + 3 hours, 32567, -723);
        _assertCounts(1, 0, id);

        vm.warp(START + 1 days);
        _assertObservations(id, 1, START + 3 hours, 32567, -723);
    }

    function testBurstAcceptsAltitudeBoundariesAndSignedTemperatureExtremes() public {
        uint256 low = _launch(alice, SERIAL_A, 100);
        uint256 high = _launch(bob, SERIAL_B, 3000);
        vm.warp(START + 1 hours);
        _burst(alice, low, 1000, type(int16).min);
        _assertObservations(low, 1, START + 1 hours, 1000, type(int16).min);
        _assertCounts(2, 1, low);

        vm.warp(START + 2 hours);
        _burst(bob, high, 45000, type(int16).max);
        _assertObservations(high, 1, START + 2 hours, 45000, type(int16).max);
        _assertCounts(2, 0, high);
    }

    function testRevertBadAltitudeLeavesFlightAvailableForValidBurst() public {
        uint256 id = _launch(alice, SERIAL_A, 1100);
        vm.warp(START + 90 minutes);
        vm.startPrank(alice);
        vm.expectRevert(SondeLog.BadAltitude.selector);
        sonde.burst(id, 999, -500);
        vm.expectRevert(SondeLog.BadAltitude.selector);
        sonde.burst(id, 45001, -500);
        vm.expectRevert(SondeLog.BadAltitude.selector);
        sonde.burst(id, 0, -500);
        vm.expectRevert(SondeLog.BadAltitude.selector);
        sonde.burst(id, type(uint32).max, -500);
        vm.stopPrank();

        _assertObservations(id, 0, 0, 0, 0);
        _assertCounts(1, 1, 0);
        vm.warp(START + 2 hours);
        _burst(alice, id, 1000, -500);
        _assertObservations(id, 1, START + 2 hours, 1000, -500);
        _assertCounts(1, 0, id);
    }

    function testLostEventChangesOnlyStateAndAirborneCount() public {
        uint256 id = _launch(alice, SERIAL_A, 750);
        uint256 other = _launch(bob, SERIAL_B, 1000);
        vm.warp(START + 6 hours);
        vm.expectEmit(true, false, false, true, address(sonde));
        emit SondeLog.Lost(id);
        vm.prank(alice);
        sonde.lost(id);

        _assertLaunchData(id, SERIAL_A, alice, 750, START);
        _assertObservations(id, 2, 0, 0, 0);
        _assertObservations(other, 0, 0, 0, 0);
        _assertCounts(2, 1, 0);
        _lost(bob, other);
        _assertCounts(2, 0, 0);
    }

    function testAuthorizedLauncherCanFinalizeAnotherLaunchersFlight() public {
        uint256 first = _launch(alice, SERIAL_A, 1200);
        uint256 second = _launch(alice, SERIAL_B, 1400);
        sonde.removeLauncher(alice);
        vm.warp(START + 1 hours);
        _burst(bob, first, 26000, -610);
        _lost(bob, second);

        _assertLaunchData(first, SERIAL_A, alice, 1200, START);
        _assertLaunchData(second, SERIAL_B, alice, 1400, START);
        _assertObservations(first, 1, START + 1 hours, 26000, -610);
        _assertObservations(second, 2, 0, 0, 0);
        _assertCounts(2, 0, first);
        assertEq(sonde.flightsBy(alice).length, 2);
        assertEq(sonde.flightsBy(bob).length, 0);
    }

    function testRevertNotAirborneForZeroAndUnknownIds() public {
        _expectInvalidFlight(0);
        _expectInvalidFlight(1);
        _assertCounts(0, 0, 0);

        uint256 id = _launch(alice, SERIAL_A, 1500);
        _expectInvalidFlight(0);
        _expectInvalidFlight(id + 1);
        _expectInvalidFlight(type(uint256).max);
        _assertCounts(1, 1, 0);
        _assertObservations(id, 0, 0, 0, 0);
    }

    function testRevertSecondBurstAndLossAfterBurst() public {
        uint256 id = _launch(alice, SERIAL_A, 900);
        uint256 other = _launch(bob, SERIAL_B, 1100);
        vm.warp(START + 30 minutes);
        _burst(alice, id, 25000, -470);
        vm.warp(START + 1 hours);
        _expectFinalized(id);
        _assertObservations(id, 1, START + 30 minutes, 25000, -470);
        _assertObservations(other, 0, 0, 0, 0);
        _assertCounts(2, 1, id);
    }

    function testRevertSecondLossAndBurstAfterLoss() public {
        uint256 id = _launch(alice, SERIAL_A, 900);
        uint256 other = _launch(bob, SERIAL_B, 1100);
        _lost(alice, id);
        _expectFinalized(id);
        _assertObservations(id, 2, 0, 0, 0);
        _assertObservations(other, 0, 0, 0, 0);
        _assertCounts(2, 1, 0);
    }

    function testHighestFlightTracksGreatestAltitudeAndIgnoresLosses() public {
        uint256 first = _launch(alice, SERIAL_A, 1000);
        uint256 second = _launch(bob, SERIAL_B, 1100);
        uint256 third = _launch(alice, SERIAL_C, 1200);
        uint256 fourth = _launch(bob, SERIAL_D, 1300);
        _assertCounts(4, 4, 0);

        _burst(alice, first, 25000, -500);
        _assertCounts(4, 3, first);
        _burst(bob, second, 35000, -600);
        _assertCounts(4, 2, second);
        _burst(alice, third, 34999, -700);
        _assertCounts(4, 1, second);
        _lost(bob, fourth);
        _assertCounts(4, 0, second);
    }

    function testTieKeepsEarlierIdWhenItBurstsFirst() public {
        uint256 first = _launch(alice, SERIAL_A, 1000);
        uint256 second = _launch(bob, SERIAL_B, 1000);
        vm.warp(START + 1 hours);
        _burst(alice, first, 30000, -400);
        assertEq(sonde.highestFlight(), first);
        vm.warp(START + 2 hours);
        _burst(bob, second, 30000, -900);
        _assertCounts(2, 0, first);
    }

    function testTieReplacesLaterIdWhenEarlierIdBurstsLast() public {
        uint256 first = _launch(alice, SERIAL_A, 1000);
        vm.warp(START + 10 minutes);
        uint256 second = _launch(bob, SERIAL_B, 1000);
        vm.warp(START + 1 hours);
        _burst(bob, second, 45000, -500);
        assertEq(sonde.highestFlight(), second);
        vm.warp(START + 2 hours);
        _burst(alice, first, 45000, -600);
        _assertCounts(2, 0, first);
    }

    function testTieSelectsSmallestIdAmongHighestFlightsOnly() public {
        uint256 first = _launch(alice, SERIAL_A, 1000);
        uint256 second = _launch(bob, SERIAL_B, 1000);
        uint256 third = _launch(alice, SERIAL_C, 1000);
        uint256 fourth = _launch(bob, SERIAL_D, 1000);

        _burst(bob, fourth, 32000, -500);
        assertEq(sonde.highestFlight(), fourth);
        _burst(alice, third, 32000, -500);
        assertEq(sonde.highestFlight(), third);
        _burst(alice, first, 31999, -500);
        assertEq(sonde.highestFlight(), third);
        _burst(bob, second, 32000, -500);
        _assertCounts(4, 0, second);
    }

    function testFlightsByReturnsOrderedCompleteAndSeparateHistories() public {
        assertEq(sonde.flightsBy(alice).length, 0);
        uint256 first = _launch(alice, SERIAL_A, 700);
        uint256 second = _launch(bob, SERIAL_B, 800);
        uint256 third = _launch(alice, SERIAL_C, 900);
        uint256 fourth = _launch(alice, SERIAL_D, 1000);
        assertEq(first, 1);
        assertEq(second, 2);
        assertEq(third, 3);
        assertEq(fourth, 4);

        _lost(bob, third);
        _burst(bob, first, 28000, -550);
        sonde.removeLauncher(alice);

        uint256[] memory aliceIds = sonde.flightsBy(alice);
        assertEq(aliceIds.length, 3);
        assertEq(aliceIds[0], 1);
        assertEq(aliceIds[1], 3);
        assertEq(aliceIds[2], 4);
        uint256[] memory bobIds = sonde.flightsBy(bob);
        assertEq(bobIds.length, 1);
        assertEq(bobIds[0], 2);
        assertEq(sonde.flightsBy(outsider).length, 0);
        assertEq(sonde.flightsBy(address(this)).length, 0);
        _assertCounts(4, 2, first);
        _assertObservations(fourth, 0, 0, 0, 0);
    }

    function testViewsAreReadableByUnauthorizedAccounts() public {
        uint256 id = _launch(alice, SERIAL_A, 950);
        vm.startPrank(outsider);
        _assertLaunchData(id, SERIAL_A, alice, 950, START);
        _assertObservations(id, 0, 0, 0, 0);
        _assertCounts(1, 1, 0);
        uint256[] memory ids = sonde.flightsBy(alice);
        assertEq(ids.length, 1);
        assertEq(ids[0], id);
        vm.stopPrank();
    }

    function testDirectEtherAndUnknownCalldataAreRejected() public {
        vm.deal(outsider, 2 ether);
        vm.startPrank(outsider);
        (bool directOk, ) = payable(address(sonde)).call{value: 1 ether}(new bytes(0));
        assertFalse(directOk);
        (bool unknownOk, ) = payable(address(sonde)).call{value: 1 ether}(hex"deadbeef");
        assertFalse(unknownOk);
        vm.stopPrank();
        assertEq(address(sonde).balance, 0);
        assertEq(outsider.balance, 2 ether);
    }

    function _assertRejectsValue(address actor, bytes memory payload) private {
        vm.deal(actor, 1 ether);
        vm.prank(actor);
        (bool ok, ) = payable(address(sonde)).call{value: 1 wei}(payload);
        assertFalse(ok);
        assertEq(address(sonde).balance, 0);
    }

    function testAllStateChangingFunctionsRejectEtherFromAuthorizedCallers() public {
        uint256 id = _launch(alice, SERIAL_A, 1200);
        _assertRejectsValue(address(this), abi.encodeCall(SondeLog.addLauncher, (outsider)));
        _assertRejectsValue(address(this), abi.encodeCall(SondeLog.removeLauncher, (bob)));
        _assertRejectsValue(alice, abi.encodeCall(SondeLog.launch, (SERIAL_B, uint16(1000))));
        _assertRejectsValue(alice, abi.encodeCall(SondeLog.burst, (id, uint32(30000), int16(-500))));
        _assertRejectsValue(alice, abi.encodeCall(SondeLog.lost, (id)));
        assertFalse(sonde.launchers(outsider));
        assertTrue(sonde.launchers(bob));
        _assertCounts(1, 1, 0);
        _assertObservations(id, 0, 0, 0, 0);
    }

    function testViewsRejectEther() public {
        uint256 id = _launch(alice, SERIAL_A, 1200);
        _assertRejectsValue(outsider, abi.encodeCall(SondeLog.flightOf, (id)));
        _assertRejectsValue(outsider, abi.encodeCall(SondeLog.flightsBy, (alice)));
        _assertRejectsValue(outsider, abi.encodeWithSignature("airborneCount()"));
        _assertRejectsValue(outsider, abi.encodeWithSignature("highestFlight()"));
        _assertRejectsValue(outsider, abi.encodeWithSignature("flightCount()"));
        _assertRejectsValue(outsider, abi.encodeWithSignature("forecaster()"));
        _assertRejectsValue(outsider, abi.encodeWithSignature("launchers(address)", alice));
        _assertCounts(1, 1, 0);
    }

    function testConstructorRejectsEther() public {
        vm.deal(address(this), 1 ether);
        bytes memory creationCode = type(SondeLog).creationCode;
        address deployed;
        assembly {
            deployed := create(1, add(creationCode, 0x20), mload(creationCode))
        }
        assertEq(deployed, address(0));
        assertEq(address(this).balance, 1 ether);
    }

    function testFuzzValidFlightRoundTrip(
        bytes6 serial,
        uint16 rawGrams,
        uint32 rawAltitude,
        int16 temperature,
        uint32 rawDuration
    ) public {
        uint16 grams = uint16(bound(uint256(rawGrams), 100, 3000));
        uint32 altitude = uint32(bound(uint256(rawAltitude), 1000, 45000));
        uint64 duration = uint64(bound(uint256(rawDuration), 1, 30 days));
        uint256 id = _launch(alice, serial, grams);
        assertEq(id, 1);
        _assertLaunchData(id, serial, alice, grams, START);
        _assertObservations(id, 0, 0, 0, 0);
        vm.warp(START + duration);
        _burst(bob, id, altitude, temperature);
        _assertLaunchData(id, serial, alice, grams, START);
        _assertObservations(id, 1, START + duration, altitude, temperature);
        _assertCounts(1, 0, id);
        _expectSerialUsed(bob, serial);
    }

    function testFuzzRevertInvalidBalloon(uint16 grams) public {
        vm.assume(grams < 100 || grams > 3000);
        vm.prank(alice);
        vm.expectRevert(SondeLog.BadBalloon.selector);
        sonde.launch(SERIAL_A, grams);
        _assertCounts(0, 0, 0);
        assertEq(_launch(alice, SERIAL_A, 500), 1);
    }

    function testFuzzRevertInvalidAltitude(uint32 altitude) public {
        vm.assume(altitude < 1000 || altitude > 45000);
        uint256 id = _launch(alice, SERIAL_A, 1000);
        vm.prank(alice);
        vm.expectRevert(SondeLog.BadAltitude.selector);
        sonde.burst(id, altitude, -500);
        _assertCounts(1, 1, 0);
        _assertObservations(id, 0, 0, 0, 0);
    }

    function testFuzzRankingIndependentOfBurstOrder(uint32 rawA, uint32 rawB, bool reverseOrder) public {
        uint32 altitudeA = uint32(bound(uint256(rawA), 1000, 45000));
        uint32 altitudeB = uint32(bound(uint256(rawB), 1000, 45000));
        uint256 first = _launch(alice, SERIAL_A, 1000);
        uint256 second = _launch(bob, SERIAL_B, 1000);
        if (reverseOrder) {
            _burst(bob, second, altitudeB, -500);
            assertEq(sonde.highestFlight(), second);
            _burst(alice, first, altitudeA, -600);
        } else {
            _burst(alice, first, altitudeA, -600);
            assertEq(sonde.highestFlight(), first);
            _burst(bob, second, altitudeB, -500);
        }
        uint256 expectedHighest = altitudeA >= altitudeB ? first : second;
        _assertCounts(2, 0, expectedHighest);
    }
}
