// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./IndexFeed.sol";

library IndexReader {
    function getLatestFreshValue(IndexFeed feed) internal view returns (uint256) {
        return feed.getLatestFreshValue();
    }
}
