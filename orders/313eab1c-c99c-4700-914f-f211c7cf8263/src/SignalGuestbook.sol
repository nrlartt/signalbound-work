// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SignalGuestbook
/// @notice A minimal onchain guestbook for Sepolia.
contract SignalGuestbook {
    uint256 public noteCount;

    /// @notice Unix timestamp of the most recent note posted by each sender.
    mapping(address => uint64) public lastNote;

    event NotePosted(
        uint256 indexed id,
        address indexed author,
        string message,
        uint64 timestamp
    );

    error EmptyMessage();
    error MessageTooLong();

    /// @notice Posts a UTF-8 message whose byte length is between 1 and 160.
    /// @param message The message to post.
    function postNote(string calldata message) external {
        uint256 length = bytes(message).length;
        if (length == 0) revert EmptyMessage();
        if (length > 160) revert MessageTooLong();

        uint256 id = ++noteCount;
        uint64 timestamp = uint64(block.timestamp);
        lastNote[msg.sender] = timestamp;

        emit NotePosted(id, msg.sender, message, timestamp);
    }
}
