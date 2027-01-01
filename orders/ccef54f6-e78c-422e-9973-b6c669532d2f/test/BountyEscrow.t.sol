// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/BountyEscrow.sol";

contract RejectingReceiver {
    receive() external payable { revert(); }
}

contract ReentrantAttacker {
    BountyEscrow public escrow;
    uint256 public bountyId;
    uint256 public reentryAttempts;

    constructor(BountyEscrow _escrow) {
        escrow = _escrow;
    }

    function attack(uint256 id) external {
        bountyId = id;
        escrow.awardBounty(id, payable(address(this)));
    }

    receive() external payable {
        if (reentryAttempts == 0) {
            reentryAttempts = 1;
            escrow.awardBounty(bountyId, payable(address(this)));
        }
    }
}

contract BountyEscrowTest is Test {
    BountyEscrow escrow;
    address sponsor = makeAddr("sponsor");
    address winner = makeAddr("winner");

    function setUp() public {
        escrow = new BountyEscrow();
        vm.deal(sponsor, 10 ether);
    }

    function testCreate() public {
        vm.prank(sponsor);
        escrow.createBounty{value: 1 ether}(bytes32(uint256(1)));
        (address s, bytes32 th, uint256 amt, bool settled, uint256 created) = escrow.bounties(0);
        assertEq(s, sponsor);
        assertEq(amt, 1 ether);
        assertFalse(settled);
    }

    function testAward() public {
        vm.prank(sponsor);
        escrow.createBounty{value: 1 ether}(bytes32(uint256(1)));
        uint256 before = winner.balance;
        escrow.awardBounty(0, payable(winner));
        assertEq(winner.balance - before, 1 ether);
    }

    function testReentrancy() public {
        ReentrantAttacker attacker = new ReentrantAttacker(escrow);
        vm.deal(address(attacker), 2 ether);
        vm.prank(address(attacker));
        escrow.createBounty{value: 1 ether}(bytes32(uint256(1)));

        uint256 attackerBalanceBefore = address(attacker).balance;
        vm.expectRevert(bytes("transfer failed"));
        attacker.attack(0);

        assertEq(address(attacker).balance, attackerBalanceBefore);
        (, , uint256 amount, bool settled, ) = escrow.bounties(0);
        assertEq(amount, 1 ether);
        assertFalse(settled);
    }

    function testRejectingReceiverTransferFailure() public {
        RejectingReceiver r = new RejectingReceiver();
        vm.prank(sponsor);
        escrow.createBounty{value: 1 ether}(bytes32(uint256(1)));
        vm.expectRevert();
        escrow.awardBounty(0, payable(address(r)));
    }

    function testEarlyRefundRevert() public {
        vm.prank(sponsor);
        escrow.createBounty{value: 1 ether}(bytes32(uint256(1)));
        vm.prank(sponsor);
        vm.expectRevert(BountyEscrow.NotExpired.selector);
        escrow.refundBounty(0);
    }

    function testExpiredRefund() public {
        vm.prank(sponsor);
        escrow.createBounty{value: 1 ether}(bytes32(uint256(1)));
        vm.warp(block.timestamp + 8 days);
        uint256 before = sponsor.balance;
        vm.prank(sponsor);
        escrow.refundBounty(0);
        assertEq(sponsor.balance - before, 1 ether);
    }

    function testZeroValue() public {
        vm.prank(sponsor);
        vm.expectRevert(BountyEscrow.ZeroValue.selector);
        escrow.createBounty{value: 0}(bytes32(uint256(1)));
    }
}
