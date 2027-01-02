// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "./ValueFeed.sol";

contract ValueWriter {
    ValueFeed public feed;
    address public owner;
    mapping(address => bool) public reporters;

    event ReporterAdded(address reporter);
    event ReporterRemoved(address reporter);
    event ValueSubmitted(uint256 value);

    error NotOwner(address caller);
    error NotReporter(address caller);
    error ZeroValue();
    error DeviationTooLarge(uint256 oldValue, uint256 newValue);

    constructor(address feed_) {
        feed = ValueFeed(feed_);
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    function addReporter(address reporter) external onlyOwner {
        reporters[reporter] = true;
        emit ReporterAdded(reporter);
    }

    function removeReporter(address reporter) external onlyOwner {
        reporters[reporter] = false;
        emit ReporterRemoved(reporter);
    }

    function submitValue(uint256 value) external {
        if (!reporters[msg.sender]) revert NotReporter(msg.sender);
        if (value == 0) revert ZeroValue();
        uint256 oldValue = feed.value();
        if (oldValue != 0) {
            uint256 diff = value > oldValue ? value - oldValue : oldValue - value;
            if (diff * 10000 > oldValue * 2500) revert DeviationTooLarge(oldValue, value);
        }
        feed.updateValue(value, feed.roundId() + 1);
        emit ValueSubmitted(value);
    }
}
