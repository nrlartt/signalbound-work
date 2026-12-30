// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/DawnWindOracle.sol";

contract DawnWindOracleTest is Test {
    DawnWindOracle oracle;
    address admin = address(0xA);
    address o1 = address(0x1);
    address o2 = address(0x2);
    address o3 = address(0x3);

    function setUp() public {
        oracle = new DawnWindOracle(admin);
        vm.startPrank(admin);
        oracle.registerObserver(o1);
        oracle.registerObserver(o2);
        vm.stopPrank();
    }

    function testReading() public {
        vm.prank(o1); oracle.submit(bytes32("f"), 10);
        vm.prank(o2); oracle.submit(bytes32("f"), 20);
        (uint256 maxSpeed, uint256 count) = oracle.reading(bytes32("f"));
        assertEq(maxSpeed, 20);
        assertEq(count, 2);
    }

    function testRemoval() public {
        vm.prank(o1); oracle.submit(bytes32("f"), 10);
        vm.prank(o2); oracle.submit(bytes32("f"), 20);
        vm.prank(admin); oracle.removeObserver(o1);
        vm.expectRevert(DawnWindOracle.InsufficientReadings.selector);
        oracle.reading(bytes32("f"));
    }

    function testReregistration() public {
        vm.prank(admin); oracle.removeObserver(o1);
        vm.prank(admin); oracle.registerObserver(o1);
        vm.prank(o1); oracle.submit(bytes32("f"), 5);
        vm.prank(o2); oracle.submit(bytes32("f"), 7);
        (uint256 maxSpeed, uint256 count) = oracle.reading(bytes32("f"));
        assertEq(maxSpeed, 7);
        assertEq(count, 2);
    }

    function testExpiry() public {
        vm.prank(o1); oracle.submit(bytes32("f"), 10);
        vm.prank(o2); oracle.submit(bytes32("f"), 20);
        vm.warp(block.timestamp + 16 minutes);
        vm.expectRevert(DawnWindOracle.InsufficientReadings.selector);
        oracle.reading(bytes32("f"));
    }

    function testInsufficient() public {
        vm.prank(o1); oracle.submit(bytes32("f"), 10);
        vm.expectRevert(DawnWindOracle.InsufficientReadings.selector);
        oracle.reading(bytes32("f"));
    }

    function testCooldown() public {
        vm.prank(o1); oracle.submit(bytes32("f"), 10);
        vm.expectRevert(DawnWindOracle.Cooldown.selector);
        vm.prank(o1); oracle.submit(bytes32("f"), 11);
    }

    function testMaxObservers() public {
        vm.startPrank(admin);
        oracle.registerObserver(o3);
        oracle.registerObserver(address(0x4));
        oracle.registerObserver(address(0x5));
        oracle.registerObserver(address(0x6));
        vm.expectRevert(DawnWindOracle.ObserverLimit.selector);
        oracle.registerObserver(address(0x7));
        vm.stopPrank();
    }
}
