// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/BadgirReadings.sol";

contract BadgirReadingsTest is Test {
    BadgirReadings internal archive;
    address internal archivist;
    address internal monitor;

    function setUp() public {
        archivist = address(this);
        archive = new BadgirReadings();
        monitor = makeAddr("monitor");
        archive.setMonitor(monitor, true);
    }

    function testRegisterAndFetchTower() public {
        uint256 id = archive.registerTower("Yazd Old Town");
        assertEq(id, 1);
        assertEq(archive.towerCount(), 1);
        (uint256 storedId, string memory name, bool retired) = archive.getTower(id);
        assertEq(storedId, id);
        assertEq(name, "Yazd Old Town");
        assertFalse(retired);
    }

    function testCoolingCalculationIncludingNegative() public {
        uint256 id = archive.registerTower("Dowlat Abad");
        archive.addReading(id, -50, 120, 35);
        (int16 indoor, int16 outdoor, uint16 wind, int16 diff) = archive.getReading(id, 0);
        assertEq(indoor, -50);
        assertEq(outdoor, 120);
        assertEq(wind, 35);
        assertEq(diff, 170);
    }

    function testMonitorCanAddReading() public {
        uint256 id = archive.registerTower("Amir Chakhmaq");
        vm.prank(monitor);
        archive.addReading(id, 200, 260, 120);
        assertEq(archive.readingCount(id), 1);
    }

    function testRetiredTowerRejectsReadings() public {
        uint256 id = archive.registerTower("Fahadan");
        archive.retireTower(id);
        vm.expectRevert(BadgirReadings.TowerRetiredError.selector);
        archive.addReading(id, 100, 150, 50);
    }

    function testInvalidValuesRevert() public {
        uint256 id = archive.registerTower("Khan");
        vm.expectRevert(BadgirReadings.InvalidTemperature.selector);
        archive.addReading(id, -201, 100, 50);
        vm.expectRevert(BadgirReadings.InvalidTemperature.selector);
        archive.addReading(id, 100, 601, 50);
        vm.expectRevert(BadgirReadings.InvalidWindSpeed.selector);
        archive.addReading(id, 100, 150, 501);
    }

    function testUnregisteredTowerReverts() public {
        vm.expectRevert(BadgirReadings.TowerNotFound.selector);
        archive.addReading(999, 100, 150, 50);
    }

    function testNonArchivistCannotRegister() public {
        vm.prank(monitor);
        vm.expectRevert(BadgirReadings.NotArchivist.selector);
        archive.registerTower("Test");
    }
}
