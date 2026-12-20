// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/HullCatalogue.sol";

contract HullCatalogueTest is Test {
    HullCatalogue public catalogue;
    address public builder;
    address public stranger;

    function setUp() public {
        builder = makeAddr("builder");
        stranger = makeAddr("stranger");
        vm.deal(builder, 1 ether);
        vm.deal(stranger, 1 ether);
        vm.prank(builder);
        catalogue = new HullCatalogue();
    }

    function testRecordAndRead() public {
        vm.prank(builder);
        catalogue.recordHull("Skiff", "Oak", 400);

        (string memory name, string memory timber, uint16 lengthCm, uint64 launchedAt, bool seaworthy) = catalogue.hullOf(1);
        assertEq(name, "Skiff");
        assertEq(timber, "Oak");
        assertEq(lengthCm, 400);
        assertEq(seaworthy, false);
        assertEq(catalogue.hullCount(), 1);
        assertEq(catalogue.seaworthyCount(), 0);
    }

    function testMarkSeaworthyRaisesCount() public {
        vm.prank(builder);
        catalogue.recordHull("Skiff", "Oak", 400);

        vm.prank(builder);
        catalogue.markSeaworthy(1, true);
        assertEq(catalogue.seaworthyCount(), 1);

        (string memory name, string memory timber, uint16 lengthCm, uint64 launchedAt, bool status) = catalogue.hullOf(1);
        assertEq(status, true);
    }

    function testUnmarkingLowersCount() public {
        vm.prank(builder);
        catalogue.recordHull("Skiff", "Oak", 400);
        vm.prank(builder);
        catalogue.markSeaworthy(1, true);
        assertEq(catalogue.seaworthyCount(), 1);

        vm.prank(builder);
        catalogue.markSeaworthy(1, false);
        assertEq(catalogue.seaworthyCount(), 0);
    }

    function testNonBuilderReverts() public {
        vm.prank(stranger);
        vm.expectRevert(HullCatalogue.NotMasterBuilder.selector);
        catalogue.recordHull("Skiff", "Oak", 400);
    }
}