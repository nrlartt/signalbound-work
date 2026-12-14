// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/LostProperty.sol";

contract LostPropertyTest is Test {
    LostProperty public lostProperty;
    address public office;
    address public parent;
    address public stranger;

    function setUp() public {
        office = vm.addr(1);
        parent = vm.addr(2);
        stranger = vm.addr(3);
        vm.prank(office);
        lostProperty = new LostProperty();
    }

    function testReport() public {
        vm.prank(parent);
        uint256 id = lostProperty.report("Blue jumper", 0);
        assertEq(id, 1, "id should start at 1");
        assertEq(lostProperty.waitingCount(), 1, "waiting count should be 1");
        (string memory description, uint8 kind, uint8 state, address claimant) = lostProperty.itemOf(1);
        assertEq(description, "Blue jumper", "description mismatch");
        assertEq(kind, 0, "kind mismatch");
        assertEq(state, 0, "state should be waiting");
        assertEq(claimant, address(0), "claimant should be zero");
    }

    function testClaim() public {
        vm.prank(parent);
        lostProperty.report("Water bottle", 1);

        vm.prank(parent);
        lostProperty.claim(1);

        (string memory description, uint8 kind, uint8 state, address claimant) = lostProperty.itemOf(1);
        assertEq(state, 1, "state should be claimed");
        assertEq(claimant, parent, "claimant should be the parent");
        assertEq(lostProperty.waitingCount(), 0, "waiting count should be 0");
    }

    function testHandOverByOffice() public {
        vm.prank(parent);
        lostProperty.report("Lunchbox", 2);
        vm.prank(parent);
        lostProperty.claim(1);

        vm.prank(office);
        lostProperty.handOver(1);

        (string memory description, uint8 kind, uint8 state, address claimant) = lostProperty.itemOf(1);
        assertEq(state, 2, "state should be handed over");
    }

    function testHandOverByStrangerReverts() public {
        vm.prank(parent);
        lostProperty.report("Jumper", 0);
        vm.prank(parent);
        lostProperty.claim(1);

        vm.prank(stranger);
        vm.expectRevert(LostProperty.NotOffice.selector);
        lostProperty.handOver(1);
    }
}