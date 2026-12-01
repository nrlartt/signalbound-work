// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MockArbiter {
    address public arbiter;
    constructor(address _arbiter) {
        arbiter = _arbiter;
    }
}