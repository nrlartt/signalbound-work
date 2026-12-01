// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract OutcomeOracle {
    error ZeroAddress();
    error NotReporter();
    error NotArbiter();
    error AlreadyProposed();
    error WindowClosed();
    error AlreadyOverturned();
    error NotProposed();
    error NotFinal(uint256 finalAt);

    event Proposed(bytes32 indexed questionId, bool outcome);
    event Overturned(bytes32 indexed questionId, bool outcome);

    address public immutable reporter;
    address public immutable arbiter;
    uint32 public immutable challengeWindow;

    mapping(bytes32 => bool) public proposedOutcome;
    mapping(bytes32 => uint64) public proposedAt;
    mapping(bytes32 => bool) public proposed;
    mapping(bytes32 => bool) public overturned;

    constructor(address _reporter, address _arbiter, uint32 _challengeWindow) {
        if (_reporter == address(0)) revert ZeroAddress();
        if (_arbiter == address(0)) revert ZeroAddress();
        reporter = _reporter;
        arbiter = _arbiter;
        challengeWindow = _challengeWindow;
    }

    function propose(bytes32 questionId, bool outcome) external {
        if (msg.sender != reporter) revert NotReporter();
        if (proposed[questionId]) revert AlreadyProposed();
        proposedOutcome[questionId] = outcome;
        proposedAt[questionId] = uint64(block.timestamp);
        proposed[questionId] = true;
        emit Proposed(questionId, outcome);
    }

    function overturn(bytes32 questionId) external {
        if (msg.sender != arbiter) revert NotArbiter();
        if (!proposed[questionId]) revert NotProposed();
        if (block.timestamp >= uint64(proposedAt[questionId]) + challengeWindow) revert WindowClosed();
        if (overturned[questionId]) revert AlreadyOverturned();
        overturned[questionId] = true;
        proposedOutcome[questionId] = !proposedOutcome[questionId];
        emit Overturned(questionId, proposedOutcome[questionId]);
    }

    function finalOutcome(bytes32 questionId) external view returns (bool outcome) {
        if (!proposed[questionId]) revert NotProposed();
        uint256 finalAt = uint64(proposedAt[questionId]) + challengeWindow;
        if (block.timestamp < finalAt) revert NotFinal(finalAt);
        outcome = proposedOutcome[questionId];
    }
}