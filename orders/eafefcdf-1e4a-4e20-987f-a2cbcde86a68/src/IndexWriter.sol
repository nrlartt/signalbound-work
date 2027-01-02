// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./IndexFeed.sol";

contract IndexWriter {
    IndexFeed public feed;
    mapping(address => bool) public reporters;
    address public owner;

    event ReporterAdded(address indexed reporter);
    event ReporterRemoved(address indexed reporter);
    event ReadingSubmitted(address indexed reporter, uint256 value, uint256 roundId);

    error NotOwner();
    error NotReporter();
    error ZeroValue();
    error DeviationTooLarge(uint256 oldValue, uint256 newValue);

    constructor(address _feed) {
        feed = IndexFeed(_feed);
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    function addReporter(address r) external onlyOwner {
        reporters[r] = true;
        emit ReporterAdded(r);
    }

    function removeReporter(address r) external onlyOwner {
        reporters[r] = false;
        emit ReporterRemoved(r);
    }

    function submit(uint256 value) external {
        if (!reporters[msg.sender]) revert NotReporter();
        if (value == 0) revert ZeroValue();
        uint256 old = feed.value();
        if (old != 0) {
            uint256 diff = value > old ? value - old : old - value;
            if (diff * 10000 > old * 2500) revert DeviationTooLarge(old, value);
        }
        uint256 newRound = feed.roundId() + 1;
        feed.update(value, newRound);
        emit ReadingSubmitted(msg.sender, value, newRound);
    }
}
