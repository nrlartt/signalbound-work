// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/TimelockTreasury.sol";

contract TimelockTreasuryTest is Test {
    TimelockTreasury treasury;
    address admin = makeAddr("admin");
    address recipient = makeAddr("recipient");

    function setUp() public {
        treasury = new TimelockTreasury(admin, 3600);
        vm.deal(address(treasury), 10 ether);
    }

    function testDeposit() public {
        vm.deal(address(this), 1 ether);
        vm.expectEmit(true, false, false, true);
        emit TimelockTreasury.Deposited(address(this), 1 ether);
        (bool ok, ) = payable(address(treasury)).call{value: 1 ether}(new bytes(0));
        assertTrue(ok);
    }

    function testQueueAndExecute() public {
        vm.prank(admin);
        bytes32 opId = treasury.queueTransfer(recipient, 1 ether);
        vm.warp(block.timestamp + 3600);
        uint256 before = recipient.balance;
        treasury.executeTransfer(opId);
        assertEq(recipient.balance, before + 1 ether);
    }

    function testPrematureExecutionReverts() public {
        vm.prank(admin);
        bytes32 opId = treasury.queueTransfer(recipient, 1 ether);
        vm.expectRevert(TimelockTreasury.TooEarly.selector);
        treasury.executeTransfer(opId);
    }

    function testDoubleExecutionReverts() public {
        vm.prank(admin);
        bytes32 opId = treasury.queueTransfer(recipient, 1 ether);
        vm.warp(block.timestamp + 3600);
        treasury.executeTransfer(opId);
        vm.expectRevert(TimelockTreasury.AlreadyExecuted.selector);
        treasury.executeTransfer(opId);
    }

    function testCancelFlow() public {
        vm.prank(admin);
        bytes32 opId = treasury.queueTransfer(recipient, 1 ether);
        vm.prank(admin);
        treasury.cancelTransfer(opId);
        vm.warp(block.timestamp + 3600);
        vm.expectRevert(TimelockTreasury.AlreadyCancelled.selector);
        treasury.executeTransfer(opId);
    }

    function testUnauthorizedQueueReverts() public {
        vm.expectRevert(TimelockTreasury.NotAdmin.selector);
        treasury.queueTransfer(recipient, 1 ether);
    }

    function testUnauthorizedCancelReverts() public {
        vm.prank(admin);
        bytes32 opId = treasury.queueTransfer(recipient, 1 ether);
        vm.expectRevert(TimelockTreasury.NotAdmin.selector);
        treasury.cancelTransfer(opId);
    }

    function testZeroAddressConstructor() public {
        vm.expectRevert(TimelockTreasury.ZeroAddress.selector);
        new TimelockTreasury(address(0), 3600);
    }

    function testZeroAddressQueue() public {
        vm.prank(admin);
        vm.expectRevert(TimelockTreasury.ZeroAddress.selector);
        treasury.queueTransfer(address(0), 1 ether);
    }

    function testInvalidDelay() public {
        vm.expectRevert(TimelockTreasury.InvalidDelay.selector);
        new TimelockTreasury(admin, 100);
    }
}
