// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CamanchacaMeshVoucher.sol";

contract CamanchacaMeshVoucherTest is Test {
    CamanchacaMeshVoucher voucher;
    address verifier;
    address owner1;
    address owner2;

    function setUp() public {
        verifier = makeAddr("verifier");
        owner1 = makeAddr("owner1");
        owner2 = makeAddr("owner2");
        voucher = new CamanchacaMeshVoucher(verifier);
    }

    function testMintPlot() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        assertEq(id, 1);
        (uint256 plotId, string memory ridgeZone, uint256 meshAreaSqm, address o, address steward, bool hasSteward) = voucher.plots(id);
        assertEq(plotId, 1);
        assertEq(ridgeZone, "RidgeA");
        assertEq(meshAreaSqm, 100);
        assertEq(o, owner1);
        assertEq(steward, address(0));
        assertFalse(hasSteward);
    }

    function testMintPlotRevertsEmptyZone() public {
        vm.prank(owner1);
        vm.expectRevert(CamanchacaMeshVoucher.EmptyZone.selector);
        voucher.mintPlot("", 100);
    }

    function testMintPlotRevertsZeroArea() public {
        vm.prank(owner1);
        vm.expectRevert(CamanchacaMeshVoucher.ZeroArea.selector);
        voucher.mintPlot("RidgeA", 0);
    }

    function testAppointAndRevokeSteward() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        address steward = makeAddr("steward");
        vm.prank(owner1);
        voucher.appointSteward(id, steward);
        (, , , , address s, bool hs) = voucher.plots(id);
        assertEq(s, steward);
        assertTrue(hs);
        vm.prank(owner1);
        voucher.revokeSteward(id);
        (, , , , address s2, bool hs2) = voucher.plots(id);
        assertEq(s2, address(0));
        assertFalse(hs2);
    }

    function testAppointStewardRevertsAlreadySet() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner1);
        voucher.appointSteward(id, makeAddr("s"));
        vm.prank(owner1);
        vm.expectPartialRevert(CamanchacaMeshVoucher.StewardAlreadySet.selector);
        voucher.appointSteward(id, makeAddr("s2"));
    }

    function testRevokeStewardRevertsNoSteward() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner1);
        vm.expectPartialRevert(CamanchacaMeshVoucher.NoSteward.selector);
        voucher.revokeSteward(id);
    }

    function testStewardPermissionNotOwner() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner2);
        vm.expectRevert(abi.encodeWithSelector(CamanchacaMeshVoucher.NotPlotOwner.selector, id, owner2));
        voucher.appointSteward(id, makeAddr("s"));
    }

    function testBindYield() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner1);
        voucher.bindYield(id, 1, 500);
        (uint256 pid, uint256 season, uint256 yieldLiters, bool bound) = voucher.yields(id, 1);
        assertEq(pid, id);
        assertEq(season, 1);
        assertEq(yieldLiters, 500);
        assertTrue(bound);
        assertEq(voucher.cisternBalance(id), 500);
    }

    function testBindYieldRevertsAlreadyBound() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner1);
        voucher.bindYield(id, 1, 500);
        vm.prank(owner1);
        vm.expectPartialRevert(CamanchacaMeshVoucher.YieldAlreadyBound.selector);
        voucher.bindYield(id, 1, 100);
    }

    function testRecordHarvest() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(verifier);
        voucher.recordHarvest(id, 200);
        assertEq(voucher.totalHarvested(id), 200);
        assertEq(voucher.harvestCount(), 1);
    }

    function testRecordHarvestRevertsNotVerifier() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner2);
        vm.expectRevert(abi.encodeWithSelector(CamanchacaMeshVoucher.NotVerifier.selector, owner2));
        voucher.recordHarvest(id, 200);
    }

    function testDrawdownByOwner() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner1);
        voucher.bindYield(id, 1, 500);
        vm.prank(owner1);
        voucher.drawdown(id, 100, owner1);
        assertEq(voucher.cisternBalance(id), 400);
    }

    function testDrawdownBySteward() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        address steward = makeAddr("steward");
        vm.prank(owner1);
        voucher.appointSteward(id, steward);
        vm.prank(owner1);
        voucher.bindYield(id, 1, 500);
        vm.prank(steward);
        voucher.drawdown(id, 50, steward);
        assertEq(voucher.cisternBalance(id), 450);
    }

    function testDrawdownRevertsInsufficient() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner1);
        voucher.bindYield(id, 1, 100);
        vm.prank(owner1);
        vm.expectPartialRevert(CamanchacaMeshVoucher.InsufficientYield.selector);
        voucher.drawdown(id, 1000, owner1);
    }

    function testDrawdownRevertsZero() public {
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", 100);
        vm.prank(owner1);
        vm.expectRevert(CamanchacaMeshVoucher.ZeroAmount.selector);
        voucher.drawdown(id, 0, owner1);
    }

    function testFuzzMintPlot(uint256 area) public {
        area = bound(area, 1, 1e18);
        vm.prank(owner1);
        uint256 id = voucher.mintPlot("RidgeA", area);
        (, , uint256 a, , , ) = voucher.plots(id);
        assertEq(a, area);
    }
}
