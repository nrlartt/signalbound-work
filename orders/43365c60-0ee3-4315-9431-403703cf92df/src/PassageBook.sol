// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PassageBook
/// @notice Skippers file planned passages so the keeper can see who is due.
contract PassageBook {
    /// @notice Emitted when a passage is booked.
    /// @param n The passage id.
    /// @param boat The boat identifier.
    /// @param booker The address that booked the passage.
    event Booked(uint256 indexed n, bytes32 indexed boat, address booker);

    /// @notice Emitted when a passage is cancelled.
    /// @param n The passage id.
    /// @param booker The address that cancelled the passage.
    event Cancelled(uint256 indexed n, address booker);

    /// @notice The boat id is zero.
    error NoBoat();
    /// @notice The start time is not strictly in the future.
    error StartNotFuture();
    /// @notice The duration is outside the allowed range of 15 to 90 minutes.
    error BadDuration();
    /// @notice The caller is not the original booker.
    error NotBooker();
    /// @notice The passage start time is no longer in the future.
    error AlreadyStarted();
    /// @notice The passage has already been cancelled.
    error AlreadyCancelled();

    struct Passage {
        address booker;
        bytes32 boat;
        uint32 startUnix;
        uint16 durationMin;
        bool cancelled;
    }

    uint256 public nextId;
    mapping(uint256 => Passage) public passages;
    uint256 public countValue;

    /// @notice Book a planned passage.
    /// @param boat The boat identifier (must be non-zero).
    /// @param startUnix The start unix timestamp (must be strictly later than block.timestamp).
    /// @param durationMin The duration in minutes (must be 15 to 90).
    /// @return n The assigned passage id.
    function book(bytes32 boat, uint32 startUnix, uint16 durationMin) external returns (uint256 n) {
        if (boat == bytes32(0)) {
            revert NoBoat();
        }
        if (startUnix <= uint32(block.timestamp)) {
            revert StartNotFuture();
        }
        if (durationMin < 15 || durationMin > 90) {
            revert BadDuration();
        }

        n = ++nextId;
        passages[n] = Passage({
            booker: msg.sender,
            boat: boat,
            startUnix: startUnix,
            durationMin: durationMin,
            cancelled: false
        });
        countValue++;

        emit Booked(n, boat, msg.sender);
    }

    /// @notice Cancel a passage booked by the caller.
    /// @param n The passage id to cancel.
    function cancel(uint256 n) external {
        Passage storage p = passages[n];
        if (p.booker != msg.sender) {
            revert NotBooker();
        }
        if (uint32(block.timestamp) >= p.startUnix) {
            revert AlreadyStarted();
        }
        if (p.cancelled) {
            revert AlreadyCancelled();
        }

        p.cancelled = true;
        countValue--;

        emit Cancelled(n, msg.sender);
    }

    /// @notice Return the stored record for a passage.
    /// @param n The passage id.
    /// @return booker The address that booked the passage.
    /// @return boat The boat identifier.
    /// @return startUnix The start unix timestamp.
    /// @return durationMin The duration in minutes.
    /// @return cancelled Whether the passage has been cancelled.
    function record(uint256 n) external view returns (address booker, bytes32 boat, uint32 startUnix, uint16 durationMin, bool cancelled) {
        Passage storage p = passages[n];
        return (p.booker, p.boat, p.startUnix, p.durationMin, p.cancelled);
    }

    /// @notice Return the number of active (non-cancelled) passages.
    /// @return The count of active passages.
    function count() external view returns (uint256) {
        return countValue;
    }
}
