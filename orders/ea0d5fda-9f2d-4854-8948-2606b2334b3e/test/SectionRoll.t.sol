// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SectionRoll.sol";

contract SectionRollTest is Test {
    SectionRoll public roll;
    address public director = address(0x1234);
    address public singerA = address(0x5678);
    address public singerB = address(0x9abc);
    address public singerC = address(0xdef0);
    address public nonMember = address(0x1111);
    address public otherDirector = address(0x2222);

    function setUp() public {
        roll = new SectionRoll(director, 4);
    }

    function test_join_and_read() public {
        vm.prank(singerA);
        roll.join(1);
        assertEq(roll.sectionOf(singerA), 1, "section should be soprano");
        assertTrue(roll.isMember(singerA), "should be a member");
        assertEq(roll.sectionSize(1), 1, "soprano section size should be 1");

        vm.prank(singerB);
        roll.join(2);
        assertEq(roll.sectionOf(singerB), 2, "section should be alto");
        assertEq(roll.sectionSize(2), 1, "alto section size should be 1");
    }

    function test_bad_section() public {
        vm.expectRevert(SectionRoll.BadSection.selector);
        vm.prank(singerA);
        roll.join(0);
    }

    function test_double_join() public {
        vm.prank(singerA);
        roll.join(3);
        vm.expectRevert(SectionRoll.AlreadyMember.selector);
        vm.prank(singerA);
        roll.join(4);
    }

    function test_change_section_updates_sizes() public {
        vm.prank(singerA);
        roll.join(1);
        assertEq(roll.sectionSize(1), 1, "soprano size before move");
        assertEq(roll.sectionSize(4), 0, "bass size before move");

        vm.prank(singerA);
        roll.changeSection(4);
        assertEq(roll.sectionOf(singerA), 4, "should now be bass");
        assertEq(roll.sectionSize(1), 0, "soprano size after move");
        assertEq(roll.sectionSize(4), 1, "bass size after move");
    }

    function test_director_marks() public {
        vm.prank(singerA);
        roll.join(1);
        vm.prank(singerB);
        roll.join(2);

        address[] memory singers = new address[](2);
        singers[0] = singerA;
        singers[1] = singerB;
        vm.prank(director);
        roll.markPresent(1, singers);

        assertEq(roll.attended(singerA), 1, "singerA attended count");
        assertEq(roll.attended(singerB), 1, "singerB attended count");
        assertEq(roll.presentCount(1), 2, "rehearsal 1 present count");
    }

    function test_duplicate_mark_ignored() public {
        vm.prank(singerA);
        roll.join(1);

        address[] memory singers = new address[](2);
        singers[0] = singerA;
        singers[1] = singerA;
        vm.prank(director);
        roll.markPresent(1, singers);

        assertEq(roll.attended(singerA), 1, "duplicate mark should not double-count");
        assertEq(roll.presentCount(1), 1, "present count should be 1");
    }

    function test_non_member_reverts_with_address() public {
        vm.expectRevert(abi.encodeWithSelector(SectionRoll.NotMember.selector, nonMember));
        vm.prank(director);
        address[] memory singers = new address[](1);
        singers[0] = nonMember;
        roll.markPresent(1, singers);
    }

    function test_bad_rehearsal() public {
        vm.expectRevert(SectionRoll.BadRehearsal.selector);
        vm.prank(director);
        address[] memory empty = new address[](0);
        roll.markPresent(5, empty);
    }

    function test_only_director_marks() public {
        vm.prank(singerA);
        roll.join(1);

        vm.expectRevert(SectionRoll.NotDirector.selector);
        vm.prank(singerB);
        address[] memory singers = new address[](1);
        singers[0] = singerA;
        roll.markPresent(1, singers);
    }
}
