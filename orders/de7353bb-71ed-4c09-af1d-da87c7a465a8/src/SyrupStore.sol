// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SyrupStore {
    error Overflow();
    error ZeroAmount();
    error BadHive();
    error Short();

    uint32 public capacity;
    uint32 public stock;
    uint32 public totalFilled;
    uint32 public totalFedAmount;
    mapping(uint8 => uint32) public fedTo;

    constructor(uint32 _capacity) {
        if (_capacity == 0) {
            revert ZeroAmount();
        }
        capacity = _capacity;
    }

    function fill(uint32 litres) public {
        if (litres == 0) {
            revert ZeroAmount();
        }
        if (stock + litres > capacity) {
            revert Overflow();
        }
        stock += litres;
        totalFilled += litres;
    }

    function feed(uint8 hive, uint32 litres) public {
        if (hive == 0 || hive > 7) {
            revert BadHive();
        }
        if (stock < litres) {
            revert Short();
        }
        stock -= litres;
        fedTo[hive] += litres;
        totalFedAmount += litres;
    }

    function totalFed() public view returns (uint32) {
        return totalFedAmount;
    }
}