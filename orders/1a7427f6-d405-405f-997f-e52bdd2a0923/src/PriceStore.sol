// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PriceStore
/// @notice Stores the latest oracle price and enforces freshness on reads.
/// @dev Trust boundary: only the configured writer may update price state. Readers must use
///      readFreshPrice() (or PriceReader) which reverts when the value is stale.
contract PriceStore {
    /// @notice Latest reported price, expected to use 18 decimals.
    uint256 public price;
    /// @notice Timestamp of the latest successful update.
    uint256 public updatedAt;
    /// @notice Monotonic round identifier for accepted updates.
    uint256 public roundId;
    /// @notice Maximum allowed age (heartbeat) in seconds for a fresh read.
    uint256 public maxAge;
    /// @notice The only address authorized to write new price observations.
    address public writer;

    error InvalidMaxAge(uint256 min, uint256 max);
    error StalePrice(uint256 updatedAt, uint256 maxAge);
    error UnauthorizedWriter(address caller);
    error ZeroAddress();

    event PriceWritten(uint256 indexed roundId, uint256 price, uint256 updatedAt, address indexed writer);
    event WriterUpdated(address indexed previousWriter, address indexed newWriter);
    event MaxAgeUpdated(uint256 previousMaxAge, uint256 newMaxAge);

    /// @param _maxAge Heartbeat in seconds; bounded to [60, 86400].
    /// @param _writer Authorized writer address (constructor argument; mockable in tests).
    constructor(uint256 _maxAge, address _writer) {
        if (_maxAge < 60 || _maxAge > 86400) revert InvalidMaxAge(60, 86400);
        if (_writer == address(0)) revert ZeroAddress();
        maxAge = _maxAge;
        writer = _writer;
    }

    /// @notice Updates the authorized writer.
    /// @dev Restricted to the current writer so deployment can link a writer contract safely.
    /// @param newWriter The new authorized writer address.
    function setWriter(address newWriter) external {
        if (msg.sender != writer) revert UnauthorizedWriter(msg.sender);
        if (newWriter == address(0)) revert ZeroAddress();
        address previousWriter = writer;
        writer = newWriter;
        emit WriterUpdated(previousWriter, newWriter);
    }

    /// @notice Updates the heartbeat window.
    /// @param _maxAge New heartbeat in seconds; bounded to [60, 86400].
    function setMaxAge(uint256 _maxAge) external {
        if (msg.sender != writer) revert UnauthorizedWriter(msg.sender);
        if (_maxAge < 60 || _maxAge > 86400) revert InvalidMaxAge(60, 86400);
        uint256 previousMaxAge = maxAge;
        maxAge = _maxAge;
        emit MaxAgeUpdated(previousMaxAge, _maxAge);
    }

    /// @notice Stores a new price observation.
    /// @dev Only the configured writer may call this. Validation of observation quality
    ///      (non-zero, deviation) is enforced by the authorized PriceWriter component.
    /// @param newPrice The new price (18 decimals).
    /// @param newRoundId The round identifier for this observation.
    function write(uint256 newPrice, uint256 newRoundId) external {
        if (msg.sender != writer) revert UnauthorizedWriter(msg.sender);
        price = newPrice;
        updatedAt = block.timestamp;
        roundId = newRoundId;
        emit PriceWritten(newRoundId, newPrice, block.timestamp, msg.sender);
    }

    /// @notice Returns the latest price only when it is fresh.
    /// @dev Reverts with StalePrice when no value has been written yet or when the heartbeat is exceeded.
    /// @return The latest fresh price.
    function readFreshPrice() external view returns (uint256) {
        uint256 lastUpdated = updatedAt;
        uint256 heartbeat = maxAge;
        if (block.timestamp - lastUpdated > heartbeat) {
            revert StalePrice(lastUpdated, heartbeat);
        }
        return price;
    }
}
