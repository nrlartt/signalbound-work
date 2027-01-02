// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CrowdfundGoal.sol";

contract RejectingReceiver {
    receive() external payable { revert(); }
}

contract CrowdfundGoalTest is Test {
    CrowdfundGoal c;
    address beneficiary;
    uint256 goal = 10 ether;
    uint64 deadline;

    receive() external payable {}

    function setUp() public {
        beneficiary = makeAddr("beneficiary");
        deadline = uint64(block.timestamp + 1 days);
        c = new CrowdfundGoal(beneficiary, goal, deadline);
    }

    function testPledge() public {
        vm.deal(address(this), 1 ether);
        c.pledge{value: 1 ether}();
        assertEq(c.pledges(address(this)), 1 ether);
        assertEq(c.totalPledged(), 1 ether);
    }

    function testClaimSuccess() public {
        vm.deal(address(this), goal);
        c.pledge{value: goal}();
        vm.warp(deadline);
        vm.prank(beneficiary);
        c.claim();
        assertEq(beneficiary.balance, goal);
        assertEq(c.claimed(), true);
    }

    function testClaimRevertNotBeneficiary() public {
        vm.deal(address(this), goal);
        c.pledge{value: goal}();
        vm.warp(deadline);
        vm.expectRevert(CrowdfundGoal.InvalidBeneficiary.selector);
        c.claim();
    }

    function testClaimRevertGoalNotMet() public {
        vm.deal(address(this), 1 ether);
        c.pledge{value: 1 ether}();
        vm.warp(deadline);
        vm.prank(beneficiary);
        vm.expectRevert(CrowdfundGoal.GoalNotMet.selector);
        c.claim();
    }

    function testClaimRevertAlreadyClaimed() public {
        vm.deal(address(this), goal);
        c.pledge{value: goal}();
        vm.warp(deadline);
        vm.prank(beneficiary);
        c.claim();
        vm.prank(beneficiary);
        vm.expectRevert(CrowdfundGoal.AlreadyClaimed.selector);
        c.claim();
    }

    function testRefundSuccess() public {
        vm.deal(address(this), 1 ether);
        c.pledge{value: 1 ether}();
        vm.warp(deadline);
        uint256 before = address(this).balance;
        c.refund();
        assertEq(address(this).balance, before + 1 ether);
        assertEq(c.pledges(address(this)), 0);
    }

    function testRefundRevertGoalMet() public {
        vm.deal(address(this), goal);
        c.pledge{value: goal}();
        vm.warp(deadline);
        vm.expectRevert(CrowdfundGoal.GoalMet.selector);
        c.refund();
    }

    function testRefundRevertZeroPledge() public {
        vm.warp(deadline);
        vm.expectRevert(CrowdfundGoal.ZeroPledge.selector);
        c.refund();
    }

    function testPledgeRevertDeadlinePassed() public {
        vm.warp(deadline);
        vm.deal(address(this), 1 ether);
        vm.expectRevert(CrowdfundGoal.DeadlinePassed.selector);
        c.pledge{value: 1 ether}();
    }

    function testConstructorInvalid() public {
        vm.expectRevert(CrowdfundGoal.InvalidFundingGoal.selector);
        new CrowdfundGoal(beneficiary, 0, deadline);
    }

    function testRejectingReceiverRefund() public {
        RejectingReceiver r = new RejectingReceiver();
        vm.deal(address(r), 1 ether);
        vm.prank(address(r));
        c.pledge{value: 1 ether}();
        vm.warp(deadline);
        vm.prank(address(r));
        vm.expectRevert();
        c.refund();
    }
}
