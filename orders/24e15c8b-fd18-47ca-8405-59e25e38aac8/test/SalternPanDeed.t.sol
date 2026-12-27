// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/SalternPanDeed.sol";

contract SalternPanDeedTest is Test {
    SalternPanDeed deed;
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        deed = new SalternPanDeed();
    }

    function testMint() public {
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier.Warming, 100);
        assertEq(id, 1);
        assertEq(deed.ownerOf(1), alice);
        assertEq(deed.balanceOf(alice), 1);
    }

    function testZeroAddressMint() public {
        vm.expectRevert(SalternPanDeed.ZeroAddress.selector);
        deed.mint(address(0), SalternPanDeed.BasinTier.Warming, 100);
    }

    function testCap() public {
        for (uint256 i = 0; i < 5000; i++) {
            deed.mint(alice, SalternPanDeed.BasinTier.Warming, 1);
        }
        vm.expectRevert(SalternPanDeed.CapReached.selector);
        deed.mint(alice, SalternPanDeed.BasinTier.Warming, 1);
    }

    function testHarvest() public {
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier.Gypsum, 50);
        vm.prank(alice);
        deed.endorseHarvest(id, 1, 10);
        SalternPanDeed.Deed memory d = deed.getDeed(id);
        assertEq(d.harvestKg, 10);
        assertEq(deed.getSeasonalHarvest(id, 1), 10);
    }

    function testHarvestAccumulation() public {
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier.Gypsum, 50);
        vm.startPrank(alice);
        deed.endorseHarvest(id, 1, 10);
        deed.endorseHarvest(id, 2, 20);
        deed.endorseHarvest(id, 1, 5);
        vm.stopPrank();
        SalternPanDeed.Deed memory d = deed.getDeed(id);
        assertEq(d.harvestKg, 35);
        assertEq(deed.getSeasonalHarvest(id, 1), 15);
        assertEq(deed.getSeasonalHarvest(id, 2), 20);
    }

    function testNotOwnerHarvest() public {
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier.Gypsum, 50);
        vm.expectRevert(SalternPanDeed.NotOwner.selector);
        deed.endorseHarvest(id, 1, 10);
    }

    function testInvalidTokenGetDeed() public {
        vm.expectRevert(SalternPanDeed.InvalidToken.selector);
        deed.getDeed(999);
    }

    function testInvalidTokenHarvest() public {
        vm.expectRevert(SalternPanDeed.InvalidToken.selector);
        deed.endorseHarvest(999, 1, 10);
    }

    function testGetDeed() public {
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier.Crystallizer, 75);
        SalternPanDeed.Deed memory d = deed.getDeed(id);
        assertEq(uint256(d.basinTier), uint256(SalternPanDeed.BasinTier.Crystallizer));
        assertEq(d.limestoneAreaSqm, 75);
        assertEq(d.harvestKg, 0);
    }

    function testHarvestEvent() public {
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier.Warming, 10);
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit SalternPanDeed.HarvestEndorsed(id, 3, 4, 4);
        deed.endorseHarvest(id, 3, 4);
    }

    function testMintEvent() public {
        vm.expectEmit(true, true, false, true);
        emit SalternPanDeed.DeedMinted(1, alice, SalternPanDeed.BasinTier.Warming, 100);
        deed.mint(alice, SalternPanDeed.BasinTier.Warming, 100);
    }

    function testFuzzMint(uint8 tier, uint256 area) public {
        vm.assume(uint256(tier) < 3);
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier(tier), area);
        assertEq(id, deed.totalSupply());
    }

    function testFuzzHarvest(uint256 season, uint256 kg) public {
        uint256 id = deed.mint(alice, SalternPanDeed.BasinTier.Warming, 10);
        vm.prank(alice);
        deed.endorseHarvest(id, season, kg);
        assertEq(deed.getSeasonalHarvest(id, season), kg);
        assertEq(deed.getDeed(id).harvestKg, kg);
    }
}
