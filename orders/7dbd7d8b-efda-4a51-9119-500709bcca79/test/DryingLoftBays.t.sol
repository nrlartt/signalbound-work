pragma solidity 0.8.24;

import "forge-std/Test.sol";

import {DryingLoftBays} from "../src/DryingLoftBays.sol";

contract DryingLoftBaysTest is Test {
    DryingLoftBays public loft;

    function setUp() public {
        loft = new DryingLoftBays();
    }

    function test_open_and_hang() public {
        loft.openBay(1, 100);
        loft.hangCoil(1, 50);

        (bool exists, uint16 maxCoilKg, address owner, uint16 coilKg) = loft.bayOf(1);
        assertTrue(exists);
        assertEq(maxCoilKg, 100);
        assertEq(owner, address(this));
        assertEq(coilKg, 50);
        assertEq(loft.emptyBayCount(), 0);
        assertEq(loft.bayCount(), 1);
    }

    function test_heavy_coil_reverts() public {
        loft.openBay(1, 100);
        vm.expectRevert(DryingLoftBays.CoilTooHeavy.selector);
        loft.hangCoil(1, 101);
    }

    function test_taken_bay_reverts() public {
        loft.openBay(1, 100);
        loft.hangCoil(1, 50);
        vm.expectRevert(DryingLoftBays.BayTaken.selector);
        loft.hangCoil(1, 30);
    }

    function test_owner_takes_down() public {
        loft.openBay(1, 100);
        loft.hangCoil(1, 50);
        loft.takeDown(1);

        (bool exists, uint16 maxCoilKg, address owner, uint16 coilKg) = loft.bayOf(1);
        assertTrue(exists);
        assertEq(maxCoilKg, 100);
        assertEq(owner, address(0));
        assertEq(coilKg, 0);
        assertEq(loft.emptyBayCount(), 1);
    }

    function test_keeper_clears_bay() public {
        loft.openBay(1, 100);
        vm.prank(address(0x1234));
        loft.hangCoil(1, 50);
        vm.prank(loft.loftKeeper());
        loft.takeDown(1);

        (bool exists, uint16 maxCoilKg, address owner, uint16 coilKg) = loft.bayOf(1);
        assertTrue(exists);
        assertEq(owner, address(0));
        assertEq(coilKg, 0);
    }

    function test_outsider_cannot_open() public {
        vm.prank(address(0x5678));
        vm.expectRevert(DryingLoftBays.NotLoftKeeper.selector);
        loft.openBay(1, 100);
    }
}