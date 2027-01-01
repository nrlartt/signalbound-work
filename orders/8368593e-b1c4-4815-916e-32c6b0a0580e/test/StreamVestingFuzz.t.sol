// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/StreamVesting.sol";

contract StreamVestingHandler is Test {
    StreamVesting public vault;
    address public beneficiary;

    constructor(StreamVesting vault_, address beneficiary_) {
        vault = vault_;
        beneficiary = beneficiary_;
    }

    function warpTo(uint256 time) external {
        time = bound(time, block.timestamp, vault.start() + vault.duration() + 1_000_000);
        vm.warp(time);
    }

    function claimAsBeneficiary() external {
        uint256 vested = vault.vestedAmount(block.timestamp);
        if (vested <= vault.claimed()) return;
        vm.prank(beneficiary);
        vault.claim();
    }

    receive() external payable {}
}

contract RejectingReceiver {
    function claimFrom(StreamVesting vault) external {
        vault.claim();
    }

    receive() external payable {
        revert("reject");
    }
}

contract StreamVestingFuzzTest is Test {
    receive() external payable {}

    function testFuzz_ConservationAndBoundaries(
        uint256 start,
        uint256 duration,
        uint256 totalAllocation,
        uint256 t1,
        uint256 t2
    ) public {
        start = bound(start, 1, 1_000_000);
        duration = bound(duration, 1, 1_000_000);
        totalAllocation = bound(totalAllocation, 1 wei, 1000 ether);
        t1 = bound(t1, 0, start + duration + 1_000_000);
        t2 = bound(t2, 0, start + duration + 1_000_000);

        vm.deal(address(this), totalAllocation);
        StreamVesting vault = new StreamVesting{value: totalAllocation}(address(this), start, duration);

        uint256 v1 = vault.vestedAmount(t1);
        uint256 v2 = vault.vestedAmount(t2);
        uint256 tLow = t1 < t2 ? t1 : t2;
        uint256 tHigh = t1 < t2 ? t2 : t1;

        assertLe(v1, totalAllocation);
        assertLe(v2, totalAllocation);
        if (t1 <= start) assertEq(v1, 0);
        if (t1 >= start + duration) assertEq(v1, totalAllocation);
        if (t2 <= start) assertEq(v2, 0);
        if (t2 >= start + duration) assertEq(v2, totalAllocation);
        assertLe(vault.vestedAmount(tLow), vault.vestedAmount(tHigh));

        assertEq(vault.claimed() + vault.remaining(), totalAllocation);
    }

    function testFuzz_RepeatedClaimsNoExtraTransfer(
        uint256 start,
        uint256 duration,
        uint256 totalAllocation,
        uint256 warpTime
    ) public {
        start = bound(start, 1, 1_000_000);
        duration = bound(duration, 1, 1_000_000);
        totalAllocation = bound(totalAllocation, 1 wei, 1000 ether);
        warpTime = bound(warpTime, start + 1, start + duration);

        uint256 minTime = start + ((duration + totalAllocation - 1) / totalAllocation);
        if (warpTime < minTime) {
            warpTime = minTime;
        }
        if (warpTime > start + duration) {
            warpTime = start + duration;
        }

        vm.deal(address(this), totalAllocation);
        StreamVesting vault = new StreamVesting{value: totalAllocation}(address(this), start, duration);

        vm.warp(warpTime);
        uint256 before = address(this).balance;
        vault.claim();
        uint256 afterFirst = address(this).balance;

        vm.expectRevert(StreamVesting.NothingToClaim.selector);
        vault.claim();
        uint256 afterSecond = address(this).balance;

        assertEq(afterSecond, afterFirst);
        assertGt(afterFirst, before);
        assertEq(vault.claimed(), vault.vestedAmount(block.timestamp));
        assertEq(vault.claimed() + vault.remaining(), vault.totalAllocation());
    }

    function testFuzz_PartialClaimsConservation(
        uint256 start,
        uint256 duration,
        uint256 totalAllocation,
        uint256 t1,
        uint256 t2
    ) public {
        start = bound(start, 1, 1_000_000);
        duration = bound(duration, 1, 1_000_000);
        totalAllocation = bound(totalAllocation, 1 wei, 1000 ether);
        t1 = bound(t1, start + 1, start + duration);
        t2 = bound(t2, t1, start + duration + 1_000_000);

        uint256 minTime = start + ((duration + totalAllocation - 1) / totalAllocation);
        if (t1 < minTime) {
            t1 = minTime;
        }
        if (t1 > start + duration) {
            t1 = start + duration;
        }
        if (t2 < t1) {
            t2 = t1;
        }

        vm.deal(address(this), totalAllocation);
        StreamVesting vault = new StreamVesting{value: totalAllocation}(address(this), start, duration);

        vm.warp(t1);
        uint256 balBefore = address(this).balance;
        vault.claim();
        uint256 balAfter1 = address(this).balance;
        uint256 claimed1 = vault.claimed();

        assertEq(claimed1, vault.vestedAmount(t1));
        assertEq(balAfter1 - balBefore, claimed1);
        assertEq(vault.claimed() + vault.remaining(), totalAllocation);

        vm.warp(t2);
        uint256 claimedBeforeSecond = vault.claimed();
        uint256 vested2 = vault.vestedAmount(t2);
        if (vested2 > claimedBeforeSecond) {
            uint256 balBefore2 = address(this).balance;
            vault.claim();
            uint256 balAfter2 = address(this).balance;
            assertEq(balAfter2 - balBefore2, vested2 - claimedBeforeSecond);
        }
        uint256 claimed2 = vault.claimed();
        assertEq(claimed2, vault.vestedAmount(t2));
        assertEq(vault.claimed() + vault.remaining(), totalAllocation);
        assertGe(claimed2, claimed1);
    }

    // F1: demonstrates adversarial beneficiary behavior (rejecting ETH) as a documented limitation.
    function testFuzz_AdversarialBeneficiaryRevertLeavesStateUnchanged(
        uint256 start,
        uint256 duration,
        uint256 totalAllocation,
        uint256 warpTime
    ) public {
        start = bound(start, 1, 1_000_000);
        duration = bound(duration, 1, 1_000_000);
        totalAllocation = bound(totalAllocation, 1 wei, 1000 ether);

        RejectingReceiver receiver = new RejectingReceiver();
        vm.deal(address(this), totalAllocation);
        StreamVesting vault = new StreamVesting{value: totalAllocation}(address(receiver), start, duration);

        uint256 minTime = start + ((duration + totalAllocation - 1) / totalAllocation);
        uint256 upper = start + duration;
        if (minTime > upper) {
            minTime = upper;
        }
        warpTime = bound(warpTime, minTime, upper);

        vm.warp(warpTime);
        uint256 claimedBefore = vault.claimed();
        vm.expectRevert();
        receiver.claimFrom(vault);

        assertEq(vault.claimed(), claimedBefore);
        assertEq(vault.claimed() + vault.remaining(), vault.totalAllocation());
    }
}

contract StreamVestingInvariantTest is Test {
    StreamVesting public vault;
    StreamVestingHandler public handler;
    uint256 public totalAllocation;

    function setUp() public {
        totalAllocation = 10 ether;
        vm.deal(address(this), totalAllocation);
        vault = new StreamVesting{value: totalAllocation}(address(this), 100, 1000);
        handler = new StreamVestingHandler(vault, address(this));
        targetContract(address(handler));
    }

    receive() external payable {}

    function invariant_Conservation() public view {
        assertEq(vault.claimed() + vault.remaining(), vault.totalAllocation());
    }

    function invariant_ClaimedNeverExceedsVested() public view {
        assertLe(vault.claimed(), vault.vestedAmount(block.timestamp));
    }
}
