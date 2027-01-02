// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "./ValueFeed.sol";

contract ValueReader {
    ValueFeed public feed;

    error StaleValue(uint256 updatedAt, uint256 maxAge);

    constructor(address feed_) {
        feed = ValueFeed(feed_);
    }

    function readFreshValue() external view returns (uint256) {
        uint256 updatedAt = feed.updatedAt();
        uint256 maxAge = feed.maxAge();
        if (block.timestamp - updatedAt > maxAge) revert StaleValue(updatedAt, maxAge);
        return feed.value();
    }
}
