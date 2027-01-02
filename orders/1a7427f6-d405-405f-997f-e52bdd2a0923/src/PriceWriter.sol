// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PriceStore} from "./PriceStore.sol";

/// @title PriceWriter
/// @notice Authorized observation submission contract for PriceStore.
/// @dev Trust boundary: only the owner manages reporters; only whitelisted reporters may submit.
///      Submissions enforce non-zero prices and a maximum 20% single-step deviation from the last price.
contract PriceWriter {
    PriceStore public immutable store;
    address public owner;
    mapping(address => bool) public reporters;

    uint256 public constant MAX_DEVIATION_BPS = 2000; // 20%
    uint256 public constant BPS_DENOMINATOR = 10000;

    error NotOwner(address caller);
    error NotReporter(address caller);
    error ZeroPrice();
    error ZeroAddress();
    error DeviationTooLarge(uint256 oldPrice, uint256 newPrice, uint256 maxDeviationBps);

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event ReporterUpdated(address indexed reporter, bool allowed);
    event ObservationSubmitted(address indexed reporter, uint256 indexed roundId, uint256 price);

    /// @param _store The PriceStore to write observations into.
    constructor(address _store) {
        if (_store == address(0)) revert ZeroAddress();
        store = PriceStore(_store);
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    /// @notice Transfers ownership of reporter management.
    /// @param newOwner The new owner address.
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        address previousOwner = owner;
        owner = newOwner;
        emit OwnershipTransferred(previousOwner, newOwner);
    }

    /// @notice Allows a reporter to submit observations.
    /// @param reporter The reporter address to whitelist.
    function addReporter(address reporter) external onlyOwner {
        if (reporter == address(0)) revert ZeroAddress();
        reporters[reporter] = true;
        emit ReporterUpdated(reporter, true);
    }

    /// @notice Removes a reporter's submission permission.
    /// @param reporter The reporter address to remove.
    function removeReporter(address reporter) external onlyOwner {
        reporters[reporter] = false;
        emit ReporterUpdated(reporter, false);
    }

    /// @notice Submits a new price observation.
    /// @dev Reverts if caller is not whitelisted, price is zero, or deviation exceeds 20%.
    ///      The first observation is accepted when non-zero (no prior price to compare).
    /// @param newPrice The observed price (18 decimals).
    function submit(uint256 newPrice) external {
        if (!reporters[msg.sender]) revert NotReporter(msg.sender);
        if (newPrice == 0) revert ZeroPrice();

        uint256 oldPrice = store.price();
        if (oldPrice != 0) {
            uint256 diff = newPrice > oldPrice ? newPrice - oldPrice : oldPrice - newPrice;
            // Revert when deviation is strictly greater than 20%.
            if (diff * BPS_DENOMINATOR > oldPrice * MAX_DEVIATION_BPS) {
                revert DeviationTooLarge(oldPrice, newPrice, MAX_DEVIATION_BPS);
            }
        }

        uint256 newRoundId = store.roundId() + 1;
        store.write(newPrice, newRoundId);
        emit ObservationSubmitted(msg.sender, newRoundId, newPrice);
    }
}
