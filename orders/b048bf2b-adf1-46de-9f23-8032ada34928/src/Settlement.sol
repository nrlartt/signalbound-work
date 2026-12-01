// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./OutcomeOracle.sol";

contract Settlement {
    error AlreadySettled();
    error OracleZeroAddress();

    event Settled(bytes32 indexed questionId, bool outcome);

    OutcomeOracle public immutable oracle;
    mapping(bytes32 => bool) public settled;
    mapping(bytes32 => bool) public outcome;

    constructor(OutcomeOracle _oracle) {
        if (address(_oracle) == address(0)) revert OracleZeroAddress();
        oracle = _oracle;
    }

    function settle(bytes32 questionId) external returns (bool) {
        if (settled[questionId]) revert AlreadySettled();
        bool finalResult = oracle.finalOutcome(questionId);
        settled[questionId] = true;
        outcome[questionId] = finalResult;
        emit Settled(questionId, finalResult);
        return finalResult;
    }

    function finalOutcome(bytes32 questionId) external view returns (bool) {
        return oracle.finalOutcome(questionId);
    }
}