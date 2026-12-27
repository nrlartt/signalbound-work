// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/CavernDetectorBadge.sol";

contract CavernDetectorBadgeTest is Test {
    CavernDetectorBadge badge;

    function setUp() public {
        badge = new CavernDetectorBadge();
    }

    function testMintRecordsBadge() public {
        vm.expectEmit(true, true, false, true);
        emit CavernDetectorBadge.BadgeMinted(1, address(this), "HallA", 7, 42);
        uint256 id = badge.mint("HallA", 7, 42);
        assertEq(id, 1);
        assertEq(badge.ownerOf(1), address(this));
        (string memory hall, uint256 sector, uint256 epoch) = badge.badges(1);
        assertEq(hall, "HallA");
        assertEq(sector, 7);
        assertEq(epoch, 42);
        assertEq(badge.balanceOf(address(this)), 1);
    }

    function testSupplyCap() public {
        vm.store(address(badge), bytes32(uint256(0)), bytes32(uint256(11999)));
        uint256 id = badge.mint("HallC", 1, 1);
        assertEq(id, 12000);
        vm.expectRevert(CavernDetectorBadge.SupplyCapReached.selector);
        badge.mint("HallC", 1, 1);
    }

    function testStampCalibration() public {
        uint256 id = badge.mint("HallA", 1, 1);
        bytes32 run = keccak256("run-1");
        vm.expectEmit(true, true, true, true);
        emit CavernDetectorBadge.CalibrationStamped(id, address(this), run, block.timestamp);
        badge.stampCalibration(id, run);
        assertTrue(badge.stampedRuns(run));
        assertEq(badge.scoreboardLength(), 1);
        (address stamper, uint256 badgeId, bytes32 runHash, uint256 timestamp) = badge.scoreboard(0);
        assertEq(stamper, address(this));
        assertEq(badgeId, id);
        assertEq(runHash, run);
        assertEq(timestamp, block.timestamp);
    }

    function testStampRequiresHolder() public {
        uint256 id = badge.mint("HallA", 1, 1);
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(CavernDetectorBadge.NotBadgeHolder.selector);
        badge.stampCalibration(id, keccak256("run-2"));
    }

    function testDuplicateRunReverts() public {
        uint256 id = badge.mint("HallA", 1, 1);
        bytes32 run = keccak256("run-3");
        badge.stampCalibration(id, run);
        vm.expectRevert(CavernDetectorBadge.AlreadyStamped.selector);
        badge.stampCalibration(id, run);
    }

    function testDuplicateRunByDifferentHolderReverts() public {
        uint256 firstId = badge.mint("HallA", 1, 1);
        bytes32 run = keccak256("shared-run");
        badge.stampCalibration(firstId, run);

        address other = makeAddr("other");
        vm.deal(other, 1 ether);
        vm.prank(other);
        uint256 secondId = badge.mint("HallB", 2, 2);
        vm.prank(other);
        vm.expectRevert(CavernDetectorBadge.AlreadyStamped.selector);
        badge.stampCalibration(secondId, run);
    }

    function testInvalidHallCode() public {
        vm.expectRevert(CavernDetectorBadge.InvalidHallCode.selector);
        badge.mint("", 1, 1);
        vm.expectRevert(CavernDetectorBadge.InvalidHallCode.selector);
        badge.mint("HallD", 1, 1);
    }

    function testInvalidSectorIndex() public {
        vm.expectRevert(CavernDetectorBadge.InvalidSectorIndex.selector);
        badge.mint("HallA", 1000, 1);
    }

    function testInvalidCalibrationEpoch() public {
        vm.expectRevert(CavernDetectorBadge.InvalidCalibrationEpoch.selector);
        badge.mint("HallA", 1, 0);
    }

    function testInvalidBadgeId() public {
        badge.mint("HallA", 1, 1);
        vm.expectRevert(CavernDetectorBadge.InvalidBadgeId.selector);
        badge.stampCalibration(0, keccak256("run"));
        vm.expectRevert(CavernDetectorBadge.InvalidBadgeId.selector);
        badge.stampCalibration(2, keccak256("run"));
    }

    function testInvalidRunHash() public {
        uint256 id = badge.mint("HallA", 1, 1);
        vm.expectRevert(CavernDetectorBadge.InvalidRunHash.selector);
        badge.stampCalibration(id, bytes32(0));
    }

    function testBalanceUpdates() public {
        assertEq(badge.balanceOf(address(this)), 0);
        badge.mint("HallA", 1, 1);
        assertEq(badge.balanceOf(address(this)), 1);
        badge.mint("HallB", 2, 2);
        assertEq(badge.balanceOf(address(this)), 2);
        assertEq(badge.totalSupply(), 2);
    }

    function testFuzzMint(uint8 sector, uint256 epoch) public {
        vm.assume(sector < 1000);
        vm.assume(epoch > 0);
        string[3] memory halls = ["HallA", "HallB", "HallC"];
        uint256 hallIndex = uint256(sector) % 3;
        uint256 id = badge.mint(halls[hallIndex], sector, epoch);
        assertEq(id, badge.totalSupply());
        assertEq(badge.ownerOf(id), address(this));
        assertEq(badge.balanceOf(address(this)), id);
    }

    function testFuzzStamp(bytes32 runHash) public {
        vm.assume(runHash != bytes32(0));
        uint256 id = badge.mint("HallC", 1, 1);
        badge.stampCalibration(id, runHash);
        assertTrue(badge.stampedRuns(runHash));
        assertEq(badge.scoreboardLength(), 1);
    }
}
