// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/KarstGrottoPermit.sol";

contract KarstGrottoPermitTest is Test {
    KarstGrottoPermit permit;

    function setUp() public {
        permit = new KarstGrottoPermit();
    }

    function testMint() public {
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.PivkaSiphon, 100, 5);
        assertEq(id, 1);
        assertEq(permit.ownerOf(1), address(this));
    }

    function testGetPermit() public {
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.RekaCanyon, 42, 7);
        (
            KarstGrottoPermit.CavernZone zone,
            uint256 depth,
            uint256 count,
            uint256[] memory timestamps
        ) = permit.getPermit(id);
        assertEq(uint256(zone), uint256(KarstGrottoPermit.CavernZone.RekaCanyon));
        assertEq(depth, 42);
        assertEq(count, 7);
        assertEq(timestamps.length, 0);
    }

    function testSurveyCount() public {
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.OlmSanctuary, 10, 0);
        assertEq(permit.surveyCount(id), 0);
        permit.appendSurvey(id);
        assertEq(permit.surveyCount(id), 1);
    }

    function testAppendSurveyIncrementsCount() public {
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.PivkaSiphon, 100, 5);
        permit.appendSurvey(id);
        (,, uint256 count, uint256[] memory ts) = permit.getPermit(id);
        assertEq(count, 6);
        assertEq(ts.length, 1);
        assertEq(ts[0], block.timestamp);
    }

    function testMultipleAppendedSurveys() public {
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.PivkaSiphon, 100, 0);
        permit.appendSurvey(id);
        vm.warp(block.timestamp + 10);
        permit.appendSurvey(id);
        vm.warp(block.timestamp + 20);
        permit.appendSurvey(id);
        (,, uint256 count, uint256[] memory ts) = permit.getPermit(id);
        assertEq(count, 3);
        assertEq(ts.length, 3);
        assertEq(ts[0], block.timestamp - 30);
        assertEq(ts[1], block.timestamp - 20);
        assertEq(ts[2], block.timestamp);
        assertEq(permit.surveyCount(id), 3);
    }

    function testAllCavernZones() public {
        uint256 a = permit.mint(KarstGrottoPermit.CavernZone.PivkaSiphon, 1, 1);
        uint256 b = permit.mint(KarstGrottoPermit.CavernZone.RekaCanyon, 2, 2);
        uint256 c = permit.mint(KarstGrottoPermit.CavernZone.OlmSanctuary, 3, 3);
        (KarstGrottoPermit.CavernZone za,,,) = permit.getPermit(a);
        (KarstGrottoPermit.CavernZone zb,,,) = permit.getPermit(b);
        (KarstGrottoPermit.CavernZone zc,,,) = permit.getPermit(c);
        assertEq(uint256(za), uint256(KarstGrottoPermit.CavernZone.PivkaSiphon));
        assertEq(uint256(zb), uint256(KarstGrottoPermit.CavernZone.RekaCanyon));
        assertEq(uint256(zc), uint256(KarstGrottoPermit.CavernZone.OlmSanctuary));
    }

    function testCap() public {
        for (uint256 i = 0; i < 4000; i++) {
            permit.mint(KarstGrottoPermit.CavernZone.RekaCanyon, 10, 1);
        }
        vm.expectRevert(KarstGrottoPermit.CapExceeded.selector);
        permit.mint(KarstGrottoPermit.CavernZone.OlmSanctuary, 10, 1);
    }

    function testCapBoundary() public {
        for (uint256 i = 0; i < 3999; i++) {
            permit.mint(KarstGrottoPermit.CavernZone.RekaCanyon, 10, 1);
        }
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.OlmSanctuary, 10, 1);
        assertEq(id, 4000);
        assertEq(permit.totalMinted(), 4000);
        vm.expectRevert(KarstGrottoPermit.CapExceeded.selector);
        permit.mint(KarstGrottoPermit.CavernZone.PivkaSiphon, 10, 1);
    }

    function testNotOwnerAppend() public {
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.PivkaSiphon, 100, 5);
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(KarstGrottoPermit.NotOwner.selector);
        permit.appendSurvey(id);
    }

    function testIndexedEvents() public {
        vm.expectEmit(true, true, false, true);
        emit KarstGrottoPermit.PermitMinted(1, address(this), KarstGrottoPermit.CavernZone.PivkaSiphon, 100);
        uint256 id = permit.mint(KarstGrottoPermit.CavernZone.PivkaSiphon, 100, 5);
        assertEq(id, 1);

        vm.expectEmit(true, false, false, true);
        emit KarstGrottoPermit.SurveyAppended(1, block.timestamp);
        permit.appendSurvey(1);
    }

    function testFuzzMint(uint8 zone, uint256 depth, uint256 count) public {
        zone = uint8(zone % 3);
        KarstGrottoPermit.CavernZone z = KarstGrottoPermit.CavernZone(zone);
        uint256 id = permit.mint(z, depth, count);
        assertGt(id, 0);
        (KarstGrottoPermit.CavernZone storedZone, uint256 storedDepth, uint256 storedCount,) = permit.getPermit(id);
        assertEq(uint256(storedZone), uint256(z));
        assertEq(storedDepth, depth);
        assertEq(storedCount, count);
    }

    function testFuzzAppendSurvey(uint8 zone, uint256 depth) public {
        zone = uint8(zone % 3);
        KarstGrottoPermit.CavernZone z = KarstGrottoPermit.CavernZone(zone);
        uint256 id = permit.mint(z, depth, 0);
        permit.appendSurvey(id);
        assertEq(permit.surveyCount(id), 1);
        (,, uint256 count,) = permit.getPermit(id);
        assertEq(count, 1);
    }
}
