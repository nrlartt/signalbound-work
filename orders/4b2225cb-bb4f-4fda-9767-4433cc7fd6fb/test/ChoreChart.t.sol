// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/ChoreChart.sol";

contract ChoreChartTest is Test {
    ChoreChart public chart;
    address public parent = address(0x123);
    address public kidA = address(0x456);
    address public kidB = address(0x789);
    address public stranger = address(0x999);

    function setUp() public {
        vm.prank(parent);
        chart = new ChoreChart();
        vm.prank(parent);
        chart.addChild(kidA, "Alice");
        vm.prank(parent);
        chart.addChild(kidB, "Bob");
    }

    function test_parent_adds_child() public {
        address newKid = address(0x111);
        vm.prank(parent);
        chart.addChild(newKid, "Sam");
        assertTrue(chart.isChild(newKid), "should be child");
        assertEq(chart.pointsOf(newKid), 0, "points start at zero");
    }

    function test_duplicate_child() public {
        vm.expectRevert(ChoreChart.AlreadyChild.selector);
        vm.prank(parent);
        chart.addChild(kidA, "Alice");
    }

    function test_chore_points_bounds() public {
        vm.expectRevert(ChoreChart.BadPoints.selector);
        vm.prank(parent);
        chart.addChore("Too many points", 101);
    }

    function test_chore_points_bounds_zero_points() public {
        vm.expectRevert(ChoreChart.BadPoints.selector);
        vm.prank(parent);
        chart.addChore("Zero points", 0);
    }

    function test_chore_points_bounds_empty_title() public {
        vm.expectRevert(ChoreChart.BadPoints.selector);
        vm.prank(parent);
        chart.addChore("", 10);
    }

    function test_chore_points_bounds_long_title() public {
        vm.expectRevert(ChoreChart.BadPoints.selector);
        vm.prank(parent);
        chart.addChore("This title is way too long because it exceeds forty bytes limit", 10);
    }

    function test_chore_points_valid() public {
        vm.prank(parent);
        uint256 id = chart.addChore("Valid chore", 50);
        assertEq(id, 1, "first chore id");
        (string memory title, uint16 points) = chart.choreOf(id);
        assertEq(title, "Valid chore", "title stored");
        assertEq(points, 50, "points stored");
    }

    function test_child_claims() public {
        vm.prank(parent);
        uint256 choreId = chart.addChore("Dishes", 10);
        vm.prank(kidA);
        chart.claim(choreId);

        (address kid, uint256 chore, uint8 state, uint64 at) = chart.claimOf(1);
        assertEq(kid, kidA, "claim kid");
        assertEq(chore, choreId, "claim chore");
        assertEq(state, 0, "claim open");
        assertTrue(at > 0, "claim timestamp set");
    }

    function test_stranger_cannot_claim() public {
        vm.prank(parent);
        uint256 choreId = chart.addChore("Dishes", 10);
        vm.expectRevert(ChoreChart.NotChild.selector);
        vm.prank(stranger);
        chart.claim(choreId);
    }

    function test_double_claim_blocked() public {
        vm.prank(parent);
        uint256 choreId = chart.addChore("Dishes", 10);
        vm.prank(kidA);
        chart.claim(choreId);
        vm.expectRevert(ChoreChart.AlreadyClaimed.selector);
        vm.prank(kidA);
        chart.claim(choreId);
    }

    function test_approve_adds_points() public {
        vm.prank(parent);
        uint256 choreId = chart.addChore("Dishes", 10);
        vm.prank(kidA);
        chart.claim(choreId);
        vm.prank(parent);
        chart.approve(1);
        assertEq(chart.pointsOf(kidA), 10, "points after approve");
        (address kid, uint256 chore, uint8 state, uint64 at) = chart.claimOf(1);
        assertEq(state, 1, "claim approved");
    }

    function test_reject_adds_nothing() public {
        vm.prank(parent);
        uint256 choreId = chart.addChore("Dishes", 10);
        vm.prank(kidA);
        chart.claim(choreId);
        vm.prank(parent);
        chart.reject(1);
        assertEq(chart.pointsOf(kidA), 0, "points unchanged after reject");
        (address kid, uint256 chore, uint8 state, uint64 at) = chart.claimOf(1);
        assertEq(state, 2, "claim rejected");
    }

    function test_decide_twice_reverts() public {
        vm.prank(parent);
        uint256 choreId = chart.addChore("Dishes", 10);
        vm.prank(kidA);
        chart.claim(choreId);
        vm.prank(parent);
        chart.approve(1);
        vm.expectRevert(ChoreChart.NotOpen.selector);
        vm.prank(parent);
        chart.reject(1);
    }

    function test_spend_reduces_points() public {
        vm.prank(parent);
        uint256 choreId = chart.addChore("Dishes", 10);
        vm.prank(kidA);
        chart.claim(choreId);
        vm.prank(parent);
        chart.approve(1);
        vm.prank(parent);
        chart.spend(kidA, 4, "ice cream");
        assertEq(chart.pointsOf(kidA), 6, "points after spend");
    }

    function test_spend_too_much() public {
        vm.expectRevert(ChoreChart.NotEnoughPoints.selector);
        vm.prank(parent);
        chart.spend(kidA, 1, "nothing");
    }

    function test_only_parent_add_child() public {
        vm.expectRevert(ChoreChart.NotParent.selector);
        vm.prank(stranger);
        chart.addChild(address(0x222), "Eve");
    }

    function test_only_parent_add_chore() public {
        vm.expectRevert(ChoreChart.NotParent.selector);
        vm.prank(stranger);
        chart.addChore("Chore", 10);
    }

    function test_only_parent_approve() public {
        vm.expectRevert(ChoreChart.NotParent.selector);
        vm.prank(stranger);
        chart.approve(1);
    }

    function test_only_parent_reject() public {
        vm.expectRevert(ChoreChart.NotParent.selector);
        vm.prank(stranger);
        chart.reject(1);
    }

    function test_only_parent_spend() public {
        vm.expectRevert(ChoreChart.NotParent.selector);
        vm.prank(stranger);
        chart.spend(kidA, 1, "treat");
    }
}