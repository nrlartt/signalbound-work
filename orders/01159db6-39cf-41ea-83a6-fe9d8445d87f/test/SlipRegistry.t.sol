// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/SlipRegistry.sol";

contract SlipRegistryTest is Test {
    SlipRegistry public registry;
    address public dockMaster;
    address public stranger;

    function setUp() public {
        dockMaster = vm.addr(1);
        stranger = vm.addr(2);
        vm.prank(dockMaster);
        registry = new SlipRegistry();
    }

    function test_create_and_dock() public {
        vm.prank(dockMaster);
        registry.createSlip(5, 400);

        (bool exists, uint16 maxLengthCm, address occupant, uint16 boatLengthCm) = registry.slipOf(5);
        assertTrue(exists);
        assertEq(maxLengthCm, 400);
        assertEq(occupant, address(0));
        assertEq(boatLengthCm, 0);
        assertEq(registry.totalSlips(), 1);

        vm.prank(stranger);
        registry.dock(5, 300);

        (exists, maxLengthCm, occupant, boatLengthCm) = registry.slipOf(5);
        assertTrue(exists);
        assertEq(occupant, stranger);
        assertEq(boatLengthCm, 300);
        assertEq(registry.freeSlipCount(), 0);
    }

    function test_oversized_boat_reverts() public {
        vm.prank(dockMaster);
        registry.createSlip(3, 300);

        vm.expectRevert(SlipRegistry.BoatTooLong.selector);
        vm.prank(stranger);
        registry.dock(3, 350);
    }

    function test_occupied_slip_reverts() public {
        vm.prank(dockMaster);
        registry.createSlip(7, 500);
        vm.prank(stranger);
        registry.dock(7, 400);

        vm.expectRevert(SlipRegistry.SlipOccupied.selector);
        vm.prank(address(vm.addr(3)));
        registry.dock(7, 400);
    }

    function test_occupant_departs() public {
        vm.prank(dockMaster);
        registry.createSlip(9, 600);
        vm.prank(stranger);
        registry.dock(9, 500);

        vm.prank(stranger);
        registry.depart(9);

        (bool exists, uint16 maxLengthCm, address occupant, uint16 boatLengthCm) = registry.slipOf(9);
        assertTrue(exists);
        assertEq(occupant, address(0));
        assertEq(boatLengthCm, 0);
        assertEq(registry.freeSlipCount(), 1);
    }

    function test_dockmaster_evicts() public {
        vm.prank(dockMaster);
        registry.createSlip(11, 700);
        vm.prank(stranger);
        registry.dock(11, 600);

        vm.prank(dockMaster);
        registry.depart(11);

        (bool exists, uint16 maxLengthCm, address occupant, uint16 boatLengthCm) = registry.slipOf(11);
        assertTrue(exists);
        assertEq(occupant, address(0));
        assertEq(boatLengthCm, 0);
    }

    function test_stranger_cannot_create() public {
        vm.expectRevert(SlipRegistry.NotDockMaster.selector);
        vm.prank(stranger);
        registry.createSlip(1, 300);
    }
}
