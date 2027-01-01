// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {RateFeed} from "./RateFeed.sol";

contract RateWriter {
    RateFeed public feed;
    mapping(address => bool) public reporters;
    address public owner;

    uint256 public constant MAX_DEVIATION_BPS = 3000; // 30%

    error UnauthorizedReporter(address caller);
    error ZeroRate();
    error DeviationTooLarge(uint256 oldRate, uint256 newRate);
    error NotOwner(address caller);

    event ReporterSet(address reporter, bool allowed);
    event RatePublished(uint256 newRate, uint256 updatedAt);

    constructor(address _feed) {
        feed = RateFeed(_feed);
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    function setReporter(address reporter, bool allowed) external onlyOwner {
        reporters[reporter] = allowed;
        emit ReporterSet(reporter, allowed);
    }

    function publish(uint256 newRate) external {
        if (!reporters[msg.sender]) revert UnauthorizedReporter(msg.sender);
        if (newRate == 0) revert ZeroRate();
        uint256 oldRate = feed.rate();
        if (oldRate != 0) {
            uint256 diff = newRate > oldRate ? newRate - oldRate : oldRate - newRate;
            if (diff * 10000 > oldRate * MAX_DEVIATION_BPS) revert DeviationTooLarge(oldRate, newRate);
        }
        feed.update(newRate, block.timestamp);
        emit RatePublished(newRate, block.timestamp);
    }
}
