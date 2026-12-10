// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/CoachVesting.sol";

contract CoachVestingTest is Test {
    CoachVesting internal vesting;
    address internal coach;
    address internal other;
    uint40 internal start;

    function setUp() public {
        vesting = new CoachVesting();
        coach = makeAddr("coach");
        other = makeAddr("other");
        start = uint40(block.timestamp);
        vesting.grant(coach, 1000, start, 10, 100);
    }

    function test_nothing_before_cliff() public {
        vm.warp(uint256(start) + 9);
        assertEq(vesting.vested(coach), 0);
        assertEq(vesting.claimable(coach), 0);
    }

    function test_jump_at_cliff_end() public {
        vm.warp(uint256(start) + 10);
        assertEq(vesting.vested(coach), 100);
    }

    function test_linear_midway() public {
        vm.warp(uint256(start) + 50);
        assertEq(vesting.vested(coach), 500);
    }

    function test_full_at_end() public {
        vm.warp(uint256(start) + 100);
        assertEq(vesting.vested(coach), 1000);
    }

    function test_claim_twice_only_new_amount() public {
        vm.warp(uint256(start) + 50);
        vm.prank(coach);
        vesting.claim();
        (uint128 total, uint40 grantStart, uint32 cliff, uint32 duration, uint128 claimed, bool revoked) =
            vesting.grantOf(coach);
        assertEq(total, 1000);
        assertEq(grantStart, start);
        assertEq(cliff, 10);
        assertEq(duration, 100);
        assertEq(claimed, 500);
        assertFalse(revoked);
        assertEq(vesting.claimable(coach), 0);

        vm.warp(uint256(start) + 75);
        vm.prank(coach);
        vesting.claim();
        (,,,, claimed,) = vesting.grantOf(coach);
        assertEq(claimed, 750);
        assertEq(vesting.claimable(coach), 0);
    }

    function test_nothing_to_claim_reverts() public {
        vm.warp(uint256(start) + 9);
        vm.expectRevert(CoachVesting.NothingToClaim.selector);
        vm.prank(coach);
        vesting.claim();
    }

    function test_revoke_freezes_vesting() public {
        vm.warp(uint256(start) + 50);
        vesting.revoke(coach);
        assertEq(vesting.vested(coach), 500);
        vm.warp(uint256(start) + 100);
        assertEq(vesting.vested(coach), 500);
        (,,,,, bool revoked) = vesting.grantOf(coach);
        assertTrue(revoked);
    }

    function test_revoke_twice_reverts() public {
        vesting.revoke(coach);
        vm.expectRevert(CoachVesting.Revoked.selector);
        vesting.revoke(coach);
    }

    function test_one_grant_per_coach() public {
        vm.expectRevert(CoachVesting.HasGrant.selector);
        vesting.grant(coach, 200, start, 0, 100);
    }

    function test_bad_grant_cliff_over_duration() public {
        vm.expectRevert(CoachVesting.BadGrant.selector);
        vesting.grant(other, 100, start, 101, 100);
    }

    function test_only_admin() public {
        vm.expectRevert(CoachVesting.NotAdmin.selector);
        vm.prank(other);
        vesting.grant(other, 100, start, 0, 100);

        vm.expectRevert(CoachVesting.NotAdmin.selector);
        vm.prank(other);
        vesting.revoke(coach);
    }

    function test_bad_grant_zero_total() public {
        vm.expectRevert(CoachVesting.BadGrant.selector);
        vesting.grant(other, 0, start, 0, 100);
    }

    function test_bad_grant_zero_duration() public {
        vm.expectRevert(CoachVesting.BadGrant.selector);
        vesting.grant(other, 100, start, 0, 0);
    }

    function test_bad_grant_zero_coach() public {
        vm.expectRevert(CoachVesting.BadGrant.selector);
        vesting.grant(address(0), 100, start, 0, 100);
    }

    function test_grant_emits_event() public {
        address freshCoach = makeAddr("fresh coach");
        vm.expectEmit(true, false, false, true);
        emit CoachVesting.Granted(freshCoach, 321);
        vesting.grant(freshCoach, 321, start, 0, 100);
    }

    function test_claim_emits_event() public {
        vm.warp(uint256(start) + 50);
        vm.expectEmit(true, false, false, true);
        emit CoachVesting.Claimed(coach, 500);
        vm.prank(coach);
        vesting.claim();
    }

    function test_revoke_emits_event() public {
        vm.warp(uint256(start) + 50);
        vm.expectEmit(true, false, false, true);
        emit CoachVesting.RevokedAt(coach, 500);
        vesting.revoke(coach);
    }
}
