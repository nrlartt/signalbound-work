// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MockReporter {
    address public reporter;
    constructor(address _reporter) {
        reporter = _reporter;
    }
}