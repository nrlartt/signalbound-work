// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/OzoneColumnRegistry.sol";

contract OzoneColumnRegistryTest is Test {
    OzoneColumnRegistry reg;
    address meteorologist = address(0x1);
    address other = address(0x2);

    function setUp() public {
        vm.prank(meteorologist);
        reg = new OzoneColumnRegistry(200);
    }

    function testValidSounding() public {
        vm.prank(meteorologist);
        reg.recordSounding(1, 300, 200, -50);
        OzoneColumnRegistry.Sounding memory s = reg.latestSounding(1);
        assertEq(s.dobsonUnits, 300);
        assertEq(reg.soundingCount(1), 1);
    }

    function testDepletionAlert() public {
        vm.prank(meteorologist);
        vm.expectEmit(true, false, false, true);
        emit OzoneColumnRegistry.SoundingRecorded(2, 180, 200, true);
        reg.recordSounding(2, 180, 200, -40);
        assertTrue(reg.isDepleted(2));
    }

    function testInvalidSector() public {
        vm.prank(meteorologist);
        vm.expectRevert(OzoneColumnRegistry.InvalidSector.selector);
        reg.recordSounding(0, 300, 200, -50);
    }

    function testInvalidFloorConstructor() public {
        vm.expectRevert(OzoneColumnRegistry.InvalidFloor.selector);
        new OzoneColumnRegistry(100);
    }

    function testUnauthorized() public {
        vm.prank(other);
        vm.expectRevert(OzoneColumnRegistry.Unauthorized.selector);
        reg.recordSounding(1, 300, 200, -50);
    }

    function testFloorUpdate() public {
        vm.prank(meteorologist);
        reg.updateDepletionFloor(220);
        assertEq(reg.depletionFloorDu(), 220);
    }
}
