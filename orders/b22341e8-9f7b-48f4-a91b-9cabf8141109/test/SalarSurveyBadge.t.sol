// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SalarSurveyBadge.sol";

contract SalarSurveyBadgeTest is Test {
    SalarSurveyBadge badge;

    function setUp() public {
        badge = new SalarSurveyBadge();
    }

    function testMint() public {
        uint256 id = badge.mint(SalarSurveyBadge.TransectZone.HexagonCore, 3650, true);
        assertEq(id, 1);
        assertEq(badge.totalSupply(), 1);
        assertEq(badge.ownerOf(1), address(this));
        assertEq(badge.balanceOf(address(this)), 1);
        (SalarSurveyBadge.TransectZone z, uint256 e, bool f) = badge.badges(1);
        assertEq(uint256(z), 0);
        assertEq(e, 3650);
        assertTrue(f);
    }

    function testCap() public {
        for (uint256 i = 0; i < 3000; i++) {
            badge.mint(SalarSurveyBadge.TransectZone.IslaIncahuasi, 4000, false);
        }
        vm.expectRevert(SalarSurveyBadge.CapExceeded.selector);
        badge.mint(SalarSurveyBadge.TransectZone.HexagonCore, 3650, true);
    }

    function testAppendCheckpoint() public {
        badge.mint(SalarSurveyBadge.TransectZone.HexagonCore, 3650, true);
        bytes32 h = keccak256("cp1");
        badge.appendCheckpoint(1, h);
        assertEq(badge.trailLength(1), 1);
        assertEq(badge.trailAt(1, 0), h);
    }

    function testTransfer() public {
        badge.mint(SalarSurveyBadge.TransectZone.HexagonCore, 3650, true);
        address bob = makeAddr("bob");
        badge.transferFrom(address(this), bob, 1);
        assertEq(badge.ownerOf(1), bob);
        assertEq(badge.balanceOf(address(this)), 0);
        assertEq(badge.balanceOf(bob), 1);
    }

    function testFuzzMint(uint8 zone, uint256 elev) public {
        vm.assume(uint256(zone) < 3);
        SalarSurveyBadge.TransectZone z = SalarSurveyBadge.TransectZone(zone);
        uint256 id = badge.mint(z, elev, false);
        assertEq(id, badge.totalSupply());
    }

    function testFuzzAppendCheckpoint(bytes32 checkpointHash) public {
        badge.mint(SalarSurveyBadge.TransectZone.HexagonCore, 3650, true);
        badge.appendCheckpoint(1, checkpointHash);
        assertEq(badge.trailLength(1), 1);
        assertEq(badge.trailAt(1, 0), checkpointHash);
    }

    function testFuzzTransfer(address to) public {
        vm.assume(to != address(0));
        badge.mint(SalarSurveyBadge.TransectZone.HexagonCore, 3650, true);
        badge.transferFrom(address(this), to, 1);
        assertEq(badge.ownerOf(1), to);
        assertEq(badge.balanceOf(address(this)), 0);
        assertEq(badge.balanceOf(to), 1);
    }
}
