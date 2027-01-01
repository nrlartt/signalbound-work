// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {RateFeed} from "./RateFeed.sol";

library RateReader {
    function readFreshRate(RateFeed feed) internal view returns (uint256) {
        return feed.readFreshRate();
    }
}
