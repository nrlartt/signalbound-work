// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CaskRegister.sol";

contract CaskRegisterTest is Test {
    CaskRegister public caskRegister;
    address public cellarer;
    address public notCellarer;

    function setUp() public {
        cellarer = makeAddr("cellarer");
        notCellarer = makeAddr("notCellarer");
        caskRegister = new CaskRegister(cellarer);
    }

    function test_fill_records_cask() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 0, 100);

        (uint8 variety, uint32 litres, uint64 filledAt, uint64 readyAt) = caskRegister.caskOf(1);

        assertEq(variety, 0);
        assertEq(litres, 100);
        assertEq(filledAt, block.timestamp);
        assertEq(readyAt, block.timestamp + 120 days);
    }

    function test_fill_in_use_reverts() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 0, 100);

        vm.prank(cellarer);
        vm.expectPartialRevert(CaskRegister.InUse.selector);
        caskRegister.fill(1, 1, 50);
    }

    function test_bad_cask_and_variety() public {
        vm.prank(cellarer);
        vm.expectPartialRevert(CaskRegister.BadCask.selector);
        caskRegister.fill(0, 0, 100);

        vm.prank(cellarer);
        vm.expectPartialRevert(CaskRegister.BadCask.selector);
        caskRegister.fill(65, 0, 100);

        vm.prank(cellarer);
        vm.expectPartialRevert(CaskRegister.BadVariety.selector);
        caskRegister.fill(1, 3, 100);
    }

    function test_volume_bounds() public {
        vm.prank(cellarer);
        vm.expectPartialRevert(CaskRegister.BadVolume.selector);
        caskRegister.fill(1, 0, 0);

        vm.prank(cellarer);
        vm.expectPartialRevert(CaskRegister.BadVolume.selector);
        caskRegister.fill(1, 0, 226);
    }

    function test_bottle_too_young_reports_ready_time() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 0, 100);

        vm.prank(cellarer);
        vm.expectRevert(abi.encodeWithSelector(CaskRegister.TooYoung.selector, block.timestamp + 120 days));
        caskRegister.bottle(1);
    }

    function test_bottle_exactly_at_ready_time() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 0, 100);

        vm.warp(block.timestamp + 120 days);

        vm.prank(cellarer);
        caskRegister.bottle(1);

        (uint8 variety, uint32 litres, uint64 filledAt, uint64 readyAt) = caskRegister.caskOf(1);
        assertEq(litres, 0);
        assertEq(caskRegister.bottledLitres(0), 100);
    }

    function test_top_up_keeps_fill_time() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 0, 100);

        (uint8 variety, uint32 litres, uint64 filledAt, uint64 readyAt) = caskRegister.caskOf(1);

        vm.prank(cellarer);
        caskRegister.topUp(1, 50);

        (uint8 varietyAfter, uint32 litresAfter, uint64 filledAtAfter, uint64 readyAtAfter) = caskRegister.caskOf(1);
        assertEq(litresAfter, 150);
        assertEq(filledAtAfter, filledAt);
    }

    function test_overfill_reverts() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 0, 200);

        vm.prank(cellarer);
        vm.expectPartialRevert(CaskRegister.Overfill.selector);
        caskRegister.topUp(1, 50);
    }

    function test_ready_casks_sorted() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 2, 100);
        vm.prank(cellarer);
        caskRegister.fill(2, 1, 100);
        vm.prank(cellarer);
        caskRegister.fill(3, 0, 100);

        vm.warp(block.timestamp + 60 days);

        uint16[] memory ready = caskRegister.readyCasks();
        assertEq(ready.length, 1);
        assertEq(ready[0], 1);

        vm.warp(block.timestamp + 30 days);

        ready = caskRegister.readyCasks();
        assertEq(ready.length, 2);
        assertEq(ready[0], 1);
        assertEq(ready[1], 2);

        vm.warp(block.timestamp + 30 days);

        ready = caskRegister.readyCasks();
        assertEq(ready.length, 3);
        assertEq(ready[0], 1);
        assertEq(ready[1], 2);
        assertEq(ready[2], 3);
    }

    function test_bottled_litres_by_variety() public {
        vm.prank(cellarer);
        caskRegister.fill(1, 0, 100);
        vm.prank(cellarer);
        caskRegister.fill(2, 1, 150);
        vm.prank(cellarer);
        caskRegister.fill(3, 2, 200);

        vm.warp(block.timestamp + 120 days);
        vm.prank(cellarer);
        caskRegister.bottle(1);

        vm.warp(block.timestamp + 90 days);
        vm.prank(cellarer);
        caskRegister.bottle(2);

        vm.warp(block.timestamp + 60 days);
        vm.prank(cellarer);
        caskRegister.bottle(3);

        assertEq(caskRegister.bottledLitres(0), 100);
        assertEq(caskRegister.bottledLitres(1), 150);
        assertEq(caskRegister.bottledLitres(2), 200);
    }

    function test_only_cellarer() public {
        vm.prank(notCellarer);
        vm.expectPartialRevert(CaskRegister.NotCellarer.selector);
        caskRegister.fill(1, 0, 100);

        vm.prank(cellarer);
        caskRegister.fill(1, 0, 100);
        vm.prank(notCellarer);
        vm.expectPartialRevert(CaskRegister.NotCellarer.selector);
        caskRegister.bottle(1);

        vm.prank(notCellarer);
        vm.expectPartialRevert(CaskRegister.NotCellarer.selector);
        caskRegister.topUp(1, 50);
    }
}