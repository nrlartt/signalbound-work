// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/BrineWellLeaseRegistry.sol";

contract BrineWellLeaseRegistryTest is Test {
    BrineWellLeaseRegistry registry;
    address owner = address(this);
    address team = address(0xBEEF);

    function setUp() public {
        registry = new BrineWellLeaseRegistry();
        registry.registerWell(1, -20133000, -67489000);
    }

    function testRegisterWell() public {
        registry.registerWell(2, 1, 2);
        (int256 lat, int256 lon, bool registered) = registry.wells(2);
        assertTrue(registered);
        assertEq(lat, 1);
        assertEq(lon, 2);
    }

    function testIssueLease() public {
        uint256 id = registry.issueLease(1, team, 100, 50);
        (uint256 wellId, address lessee, uint64 start, uint64 end, bool active) = registry.leases(id);
        assertEq(wellId, 1);
        assertEq(lessee, team);
        assertEq(start, 100);
        assertEq(end, 150);
        assertTrue(active);
    }

    function testPreventOverlap() public {
        registry.issueLease(1, team, 100, 50);
        vm.expectRevert(abi.encodeWithSelector(BrineWellLeaseRegistry.LeaseOverlap.selector, 1, 1));
        registry.issueLease(1, address(0xCAFE), 120, 50);
    }

    function testEarlyRelease() public {
        uint256 id = registry.issueLease(1, team, 100, 50);
        vm.prank(team);
        registry.releaseLease(id);
        (, , , , bool active) = registry.leases(id);
        assertFalse(active);
    }

    function testLogSample() public {
        uint256 id = registry.issueLease(1, team, 100, 50);
        vm.warp(120);
        vm.prank(team);
        vm.expectEmit(true, true, true, true);
        emit BrineWellLeaseRegistry.SampleLogged(id, 1, team, "S-1");
        registry.logSample(id, "S-1");
    }
}
