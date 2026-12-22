// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/BenchLocker.sol";

contract BenchLockerTest is Test {
    BenchLocker public locker;

    function setUp() public {
        locker = new BenchLocker();
    }

    function test_add_and_checkout() public {
        locker.addLocker(1, 500);
        locker.checkOut(1, 300);

        (bool exists, uint16 maxWeight, address holder, uint16 movement) = locker.lockerOf(1);
        assertTrue(exists);
        assertEq(maxWeight, 500);
        assertEq(holder, address(this));
        assertEq(movement, 300);
        assertEq(locker.idleLockerCount(), 0);
        assertEq(locker.totalLockers(), 1);
    }

    function test_overweight_reverts() public {
        locker.addLocker(2, 100);
        vm.expectRevert(BenchLocker.TooHeavy.selector);
        locker.checkOut(2, 101);
    }

    function test_busy_locker_reverts() public {
        locker.addLocker(3, 500);
        locker.checkOut(3, 100);
        vm.expectRevert(BenchLocker.LockerInUse.selector);
        locker.checkOut(3, 50);
    }

    function test_holder_returns() public {
        locker.addLocker(4, 500);
        locker.checkOut(4, 200);
        locker.returnLocker(4);

        (bool exists, uint16 maxWeight, address holder, uint16 movement) = locker.lockerOf(4);
        assertTrue(exists);
        assertEq(holder, address(0));
        assertEq(movement, 0);
        assertEq(locker.idleLockerCount(), 1);
    }

    function test_steward_reclaims() public {
        address other = makeAddr("other");
        locker.addLocker(5, 500);
        vm.prank(other);
        locker.checkOut(5, 100);
        vm.prank(address(locker.shopSteward()));
        locker.returnLocker(5);

        (bool exists, uint16 maxWeight, address holder, uint16 movement) = locker.lockerOf(5);
        assertTrue(exists);
        assertEq(holder, address(0));
        assertEq(movement, 0);
    }

    function test_stranger_cannot_add() public {
        address stranger = makeAddr("stranger");
        vm.prank(stranger);
        vm.expectRevert(BenchLocker.NotShopSteward.selector);
        locker.addLocker(6, 500);
    }
}