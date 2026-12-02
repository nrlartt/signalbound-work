// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/StuffChest.sol";

contract StuffChestTest is Test {
    StuffChest public chest;

    function setUp() public {
        chest = new StuffChest();
    }

    function testDepositHappyPath() public {
        bytes32 lot = bytes32(uint256(42));
        vm.expectEmit(true, true, false, false);
        emit StuffChest.Deposited(1, lot, address(this));
        uint256 id = chest.deposit(lot, 1, 100);
        assertEq(id, 1);
        assertEq(chest.count(), 1);
    }

    function testDepositZeroLotReverts() public {
        vm.expectRevert(StuffChest.NoLot.selector);
        chest.deposit(bytes32(0), 1, 100);
    }

    function testDepositBadFibreReverts() public {
        vm.expectRevert(abi.encodeWithSelector(StuffChest.BadFibre.selector, 9));
        chest.deposit(bytes32(uint256(1)), 9, 100);
    }

    function testDepositWeightTooLowReverts() public {
        vm.expectRevert(abi.encodeWithSelector(StuffChest.BadWeight.selector, 9));
        chest.deposit(bytes32(uint256(2)), 1, 9);
    }

    function testDepositWeightTooHighReverts() public {
        vm.expectRevert(abi.encodeWithSelector(StuffChest.BadWeight.selector, 8001));
        chest.deposit(bytes32(uint256(3)), 1, 8001);
    }

    function testDepositRepeatedLotReverts() public {
        bytes32 lot = bytes32(uint256(7));
        chest.deposit(lot, 2, 500);
        vm.expectRevert(abi.encodeWithSelector(StuffChest.AlreadyStored.selector, lot));
        chest.deposit(lot, 3, 600);
    }

    function testCiteUnknownDepositReverts() public {
        vm.expectRevert(abi.encodeWithSelector(StuffChest.UnknownDeposit.selector, 5));
        chest.cite(5);
    }

    function testCiteIncrementsCounterAndEmits() public {
        bytes32 lot = bytes32(uint256(9));
        chest.deposit(lot, 4, 2000);
        vm.expectEmit(true, true, false, false);
        emit StuffChest.Cited(1, address(this));
        chest.cite(1);
        (address depositor, uint256 time, bytes32 lotHash, uint8 fibre, uint16 weightDag, uint256 citations) = chest.record(1);
        assertEq(citations, 1);
        chest.cite(1);
        (depositor, time, lotHash, fibre, weightDag, citations) = chest.record(1);
        assertEq(citations, 2);
    }

    function testRecordReturnsStoredValues() public {
        bytes32 lot = bytes32(uint256(15));
        chest.deposit(lot, 3, 4000);
        (address depositor, uint256 time, bytes32 lotHash, uint8 fibre, uint16 weightDag, uint256 citations) = chest.record(1);
        assertEq(depositor, address(this));
        assertEq(time, block.timestamp);
        assertEq(lotHash, lot);
        assertEq(fibre, 3);
        assertEq(weightDag, 4000);
        assertEq(citations, 0);
    }

    function testCountIncrements() public {
        assertEq(chest.count(), 0);
        chest.deposit(bytes32(uint256(100)), 1, 10);
        assertEq(chest.count(), 1);
        chest.deposit(bytes32(uint256(101)), 2, 8000);
        assertEq(chest.count(), 2);
    }

    function testAllFibreTypesAccepted() public {
        chest.deposit(bytes32(uint256(201)), 1, 10);
        chest.deposit(bytes32(uint256(202)), 2, 10);
        chest.deposit(bytes32(uint256(203)), 3, 10);
        chest.deposit(bytes32(uint256(204)), 4, 10);
        assertEq(chest.count(), 4);
    }

    function testWeightBoundariesAccepted() public {
        chest.deposit(bytes32(uint256(301)), 1, 10);
        chest.deposit(bytes32(uint256(302)), 1, 8000);
        assertEq(chest.count(), 2);
    }
}
