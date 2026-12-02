// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {EscapementBank} from "../src/EscapementBank.sol";

contract EscapementBankTest is Test {
    EscapementBank public bank;

    bytes32 public constant TYPE_ANCHOR = bytes32(uint256(1));
    bytes32 public constant TYPE_DEADBEAT = bytes32(uint256(2));
    bytes32 public constant TYPE_CYLINDER = bytes32(uint256(3));
    bytes32 public constant TYPE_DETENT = bytes32(uint256(4));

    function setUp() public {
        bank = new EscapementBank();
    }

    // --- Happy path deposits ---

    function testDepositAnchor() public {
        vm.expectEmit(true, true, false, true);
        emit EscapementBank.Deposited(1, TYPE_ANCHOR, address(this));

        uint256 n = bank.deposit(TYPE_ANCHOR, 1, 10);
        assertEq(n, 1);
        assertEq(bank.count(), 1);
    }

    function testDepositDeadbeat() public {
        uint256 n = bank.deposit(TYPE_DEADBEAT, 2, 50);
        assertEq(n, 1);
    }

    function testDepositCylinder() public {
        uint256 n = bank.deposit(TYPE_CYLINDER, 3, 200);
        assertEq(n, 1);
    }

    function testDepositDetent() public {
        uint256 n = bank.deposit(TYPE_DETENT, 4, 5);
        assertEq(n, 1);
    }

    // --- Reverts: BadKind ---

    function testRevertBadKind() public {
        vm.expectPartialRevert(EscapementBank.BadKind.selector);
        bank.deposit(TYPE_ANCHOR, 99, 10);
    }

    function testRevertBadKindZero() public {
        vm.expectPartialRevert(EscapementBank.BadKind.selector);
        bank.deposit(TYPE_ANCHOR, 0, 10);
    }

    // --- Reverts: BadTeeth ---

    function testRevertBadTeethBelowMin() public {
        vm.expectPartialRevert(EscapementBank.BadTeeth.selector);
        bank.deposit(TYPE_ANCHOR, 1, 4);
    }

    function testRevertBadTeethAboveMax() public {
        vm.expectPartialRevert(EscapementBank.BadTeeth.selector);
        bank.deposit(TYPE_ANCHOR, 1, 201);
    }

    // --- Reverts: NoType ---

    function testRevertNoType() public {
        vm.expectRevert(EscapementBank.NoType.selector);
        bank.deposit(bytes32(0), 1, 10);
    }

    // --- Reverts: AlreadyFiled ---

    function testRevertAlreadyFiled() public {
        bank.deposit(TYPE_ANCHOR, 1, 10);
        vm.expectPartialRevert(EscapementBank.AlreadyFiled.selector);
        bank.deposit(TYPE_ANCHOR, 2, 20);
    }

    // --- Reverts: UnknownDeposit ---

    function testRevertCiteUnknownDeposit() public {
        vm.expectPartialRevert(EscapementBank.UnknownDeposit.selector);
        bank.cite(1);
    }

    function testRevertRecordUnknownDeposit() public {
        vm.expectPartialRevert(EscapementBank.UnknownDeposit.selector);
        bank.record(1);
    }

    // --- Citation counting ---

    function testCiteIncrementsCounter() public {
        bank.deposit(TYPE_ANCHOR, 1, 10);

        vm.expectEmit(true, true, false, true);
        emit EscapementBank.Cited(1, address(this));

        bank.cite(1);

        (address depositor, uint256 time, bytes32 typeHash, uint8 kind, uint16 teeth, uint256 citations) = bank.record(1);
        assertEq(citations, 1);
        assertEq(depositor, address(this));
        assertEq(typeHash, TYPE_ANCHOR);
        assertEq(kind, 1);
        assertEq(teeth, 10);
    }

    function testCiteMultipleTimes() public {
        bank.deposit(TYPE_DEADBEAT, 2, 50);

        bank.cite(1);
        bank.cite(1);
        bank.cite(1);

        (,,,,, uint256 citations) = bank.record(1);
        assertEq(citations, 3);
    }

    function testCiteDifferentDepositsIndependently() public {
        bank.deposit(TYPE_CYLINDER, 3, 100);
        bank.deposit(TYPE_DETENT, 4, 75);

        bank.cite(1);
        bank.cite(1);
        bank.cite(2);

        (,,,,, uint256 c1) = bank.record(1);
        (,,,,, uint256 c2) = bank.record(2);
        assertEq(c1, 2);
        assertEq(c2, 1);
    }

    // --- Stored record ---

    function testRecordReturnsStoredValues() public {
        bank.deposit(TYPE_CYLINDER, 3, 100);

        (address depositor, uint256 time, bytes32 typeHash, uint8 kind, uint16 teeth, uint256 citations) = bank.record(1);
        assertEq(depositor, address(this));
        assertEq(time, block.timestamp);
        assertEq(typeHash, TYPE_CYLINDER);
        assertEq(kind, 3);
        assertEq(teeth, 100);
        assertEq(citations, 0);
    }

    function testIdsStartAtOneAndIncrement() public {
        uint256 n1 = bank.deposit(TYPE_ANCHOR, 1, 10);
        uint256 n2 = bank.deposit(TYPE_DEADBEAT, 2, 20);
        uint256 n3 = bank.deposit(TYPE_CYLINDER, 3, 30);
        assertEq(n1, 1);
        assertEq(n2, 2);
        assertEq(n3, 3);
        assertEq(bank.count(), 3);
    }

    // --- Events ---

    function testDepositEmitsDepositedEvent() public {
        vm.expectEmit(true, true, false, true);
        emit EscapementBank.Deposited(1, TYPE_DETENT, address(this));
        bank.deposit(TYPE_DETENT, 4, 5);
    }

    function testCiteEmitsCitedEvent() public {
        bank.deposit(TYPE_ANCHOR, 1, 10);
        vm.expectEmit(true, true, false, true);
        emit EscapementBank.Cited(1, address(this));
        bank.cite(1);
    }

    // --- No payable functions / no owner ---

    function testNoConstructorArguments() public {
        assertEq(bank.count(), 0);
    }
}