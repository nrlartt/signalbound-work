// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SkeinStock.sol";

contract SkeinStockFuzz is Test {
    SkeinStock public vault;

    uint32 ghostInitial;
    uint32 ghostAvailable;
    uint32 ghostReserved;
    uint32 ghostShipped;
    uint32 ghostTotalRestocked;

    function setUp() public {
        vault = new SkeinStock(1000);
        ghostInitial = 1000;
        ghostAvailable = 1000;
        ghostReserved = 0;
        ghostShipped = 0;
        ghostTotalRestocked = 0;
    }

    function handle(uint32 op, uint32 n) internal {
        if (op == 0) {
            vault.restock(n);
            ghostAvailable += n;
            ghostTotalRestocked += n;
        } else if (op == 1) {
            vault.reserve(n);
            ghostAvailable -= n;
            ghostReserved += n;
        } else if (op == 2) {
            vault.release(n);
            ghostReserved -= n;
            ghostAvailable += n;
        } else if (op == 3) {
            vault.ship(n);
            ghostReserved -= n;
            ghostShipped += n;
        }
    }

    function invariant_Conservation() internal view returns (bool) {
        return
            ghostInitial + ghostTotalRestocked ==
            uint32(vault.available() + vault.reserved() + vault.shipped());
    }

    function invariant_NoNegativeViews() internal view returns (bool) {
        return
            vault.available() == ghostAvailable &&
            vault.reserved() == ghostReserved &&
            vault.shipped() == ghostShipped;
    }

    function invariant_ShippedMonotone() internal view returns (bool) {
        return vault.shipped() >= ghostShipped;
    }

    function invariant_ReserveBound() internal view returns (bool) {
        return vault.reserved() <= ghostInitial + ghostTotalRestocked - ghostShipped;
    }

    function testFuzz_InvariantConservation(uint32 op, uint32 n) public {
        n = uint32(bound(uint256(n), 1, 1000));
        vm.assume(op <= 3);
        if (op == 1) {
            vm.assume(n <= ghostAvailable);
        } else if (op == 2) {
            vm.assume(n <= ghostReserved);
        } else if (op == 3) {
            vm.assume(n <= ghostReserved);
        }
        handle(op, n);
        assertTrue(invariant_Conservation(), "conservation broken");
    }

    function testFuzz_InvariantNoNegativeViews(uint32 op, uint32 n) public {
        n = uint32(bound(uint256(n), 1, 1000));
        vm.assume(op <= 3);
        if (op == 1) {
            vm.assume(n <= ghostAvailable);
        } else if (op == 2) {
            vm.assume(n <= ghostReserved);
        } else if (op == 3) {
            vm.assume(n <= ghostReserved);
        }
        handle(op, n);
        assertTrue(invariant_NoNegativeViews(), "views diverge from ghost");
    }

    function testFuzz_InvariantShippedMonotone(uint32 op, uint32 n) public {
        n = uint32(bound(uint256(n), 1, 1000));
        vm.assume(op <= 3);
        if (op == 1) {
            vm.assume(n <= ghostAvailable);
        } else if (op == 2) {
            vm.assume(n <= ghostReserved);
        } else if (op == 3) {
            vm.assume(n <= ghostReserved);
        }
        handle(op, n);
        assertTrue(invariant_ShippedMonotone(), "shipped decreased");
    }

    function testFuzz_InvariantReserveBound(uint32 op, uint32 n) public {
        n = uint32(bound(uint256(n), 1, 1000));
        vm.assume(op <= 3);
        if (op == 1) {
            vm.assume(n <= ghostAvailable);
        } else if (op == 2) {
            vm.assume(n <= ghostReserved);
        } else if (op == 3) {
            vm.assume(n <= ghostReserved);
        }
        handle(op, n);
        assertTrue(invariant_ReserveBound(), "reserved exceeds bound");
    }

    function testFuzz_ReserveThenReleaseIsNeutral(uint32 n) public {
        n = uint32(bound(uint256(n), 1, 1000));
        vm.assume(n <= ghostAvailable);
        uint32 beforeAvailable = vault.available();
        uint32 beforeReserved = vault.reserved();
        vault.reserve(n);
        vault.release(n);
        assertEq(vault.available(), beforeAvailable, "available changed");
        assertEq(vault.reserved(), beforeReserved, "reserved changed");
    }

    function testFuzz_ZeroQtyAlwaysReverts(uint32 op) public {
        vm.assume(op <= 3);
        if (op == 0) {
            vm.expectRevert(abi.encodeWithSelector(SkeinStock.ZeroQty.selector));
            vault.restock(0);
        } else if (op == 1) {
            vm.expectRevert(abi.encodeWithSelector(SkeinStock.ZeroQty.selector));
            vault.reserve(0);
        } else if (op == 2) {
            vm.expectRevert(abi.encodeWithSelector(SkeinStock.ZeroQty.selector));
            vault.release(0);
        } else {
            vm.expectRevert(abi.encodeWithSelector(SkeinStock.ZeroQty.selector));
            vault.ship(0);
        }
    }
}