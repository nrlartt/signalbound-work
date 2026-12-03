/// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SkeinStock {
    uint32 public initial;
    uint32 public available;
    uint32 public reserved;
    uint32 public shipped;
    uint32 public totalRestocked;

    error ZeroQty();
    error Short(uint32 available_);
    error Over(uint32 reserved_);

    constructor(uint32 initial_) {
        initial = initial_;
        available = initial_;
    }

    function restock(uint32 n) external {
        if (n == 0) revert ZeroQty();
        available += n;
        totalRestocked += n;
    }

    function reserve(uint32 n) external {
        if (n == 0) revert ZeroQty();
        if (n > available) revert Short(available);
        available -= n;
        reserved += n;
    }

    function release(uint32 n) external {
        if (n == 0) revert ZeroQty();
        if (n > reserved) revert Over(reserved);
        reserved -= n;
        available += n;
    }

    function ship(uint32 n) external {
        if (n == 0) revert ZeroQty();
        if (n > reserved) revert Over(reserved);
        reserved -= n;
        shipped += n;
    }

    function availableView() external view returns (uint32) {
        return available;
    }

    function reservedView() external view returns (uint32) {
        return reserved;
    }

    function shippedView() external view returns (uint32) {
        return shipped;
    }
}