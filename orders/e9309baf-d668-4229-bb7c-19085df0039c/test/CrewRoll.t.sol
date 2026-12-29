// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CrewRoll.sol";

contract CrewRollTest is Test {
    CrewRoll public roll;
    address public a = makeAddr("a");
    address public b = makeAddr("b");
    address public c = makeAddr("c");

    function setUp() public {
        address[3] memory init = [a, b, c];
        roll = new CrewRoll(init);
    }

    function testSeeded() public {
        assertTrue(roll.isMember(a));
        assertTrue(roll.isMember(b));
        assertTrue(roll.isMember(c));
        assertEq(roll.memberCount(), 3);
    }

    function testJoinNeedsTwoMembers() public {
        address x = makeAddr("x");
        vm.prank(x);
        vm.expectRevert(CrewRoll.InvalidSponsor.selector);
        roll.join(a, makeAddr("nope"));
    }

    function testJoinSuccess() public {
        address x = makeAddr("x");
        vm.prank(x);
        roll.join(a, b);
        assertTrue(roll.isMember(x));
        assertEq(roll.memberCount(), 4);
    }

    function testJoinRejectsSameSponsor() public {
        address x = makeAddr("x");
        vm.prank(x);
        vm.expectRevert(CrewRoll.SameSponsor.selector);
        roll.join(a, a);
    }

    function testCap() public {
        for (uint256 i = 0; i < 61; i++) {
            address u = address(uint160(uint256(keccak256(abi.encodePacked("u", i)))));
            vm.prank(u);
            roll.join(a, b);
        }
        assertEq(roll.memberCount(), 64);
        address z = makeAddr("z");
        vm.prank(z);
        vm.expectRevert(CrewRoll.CapReached.selector);
        roll.join(a, b);
    }

    function testLeave() public {
        vm.prank(a);
        roll.leave();
        assertFalse(roll.isMember(a));
        assertEq(roll.memberCount(), 2);
    }

    // F1: property/fuzz tests around sponsorship

    function testFuzz_joinWithTwoDistinctMemberSponsors(address newcomer, uint8 s1Idx, uint8 s2Idx) public {
        vm.assume(newcomer != address(0));
        vm.assume(!roll.isMember(newcomer));
        address[3] memory seeds = [a, b, c];
        uint256 i1 = bound(uint256(s1Idx), 0, 2);
        uint256 i2 = bound(uint256(s2Idx), 0, 2);
        address s1 = seeds[i1];
        address s2 = seeds[i2];

        vm.prank(newcomer);
        if (i1 == i2) {
            vm.expectRevert(CrewRoll.SameSponsor.selector);
            roll.join(s1, s2);
            assertFalse(roll.isMember(newcomer));
            assertEq(roll.memberCount(), 3);
        } else {
            roll.join(s1, s2);
            assertTrue(roll.isMember(newcomer));
            assertEq(roll.memberCount(), 4);
        }
    }

    function testFuzz_joinRejectsNonMemberSponsor(address newcomer, address badSponsor) public {
        vm.assume(newcomer != address(0));
        vm.assume(!roll.isMember(newcomer));
        vm.assume(!roll.isMember(badSponsor));

        vm.prank(newcomer);
        vm.expectRevert(CrewRoll.InvalidSponsor.selector);
        roll.join(a, badSponsor);
        assertFalse(roll.isMember(newcomer));
        assertEq(roll.memberCount(), 3);
    }

    function testFuzz_joinRejectsWhenCallerAlreadyMember(uint8 callerIdx) public {
        address[3] memory seeds = [a, b, c];
        address caller = seeds[bound(uint256(callerIdx), 0, 2)];
        vm.prank(caller);
        vm.expectRevert(CrewRoll.AlreadyMember.selector);
        roll.join(a, b);
    }
}
