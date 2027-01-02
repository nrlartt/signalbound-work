// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PriceStore} from "./PriceStore.sol";

/// @title PriceReader
/// @notice Read-only helper for consuming fresh prices from a PriceStore.
/// @dev Reverts with PriceStore.StalePrice(updatedAt, maxAge) when the stored value is stale.
library PriceReader {
    /// @notice Reads a fresh price from the given store.
    /// @param store The PriceStore to read from.
    /// @return The latest fresh price.
    function readFreshPrice(PriceStore store) external view returns (uint256) {
        return store.readFreshPrice();
    }
}
