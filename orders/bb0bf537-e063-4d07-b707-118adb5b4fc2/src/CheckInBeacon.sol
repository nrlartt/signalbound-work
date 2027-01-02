// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CheckInBeacon
/// @notice Lightweight onchain daily check-in and streak beacon.
contract CheckInBeacon {
    struct Status {
        uint64 lastCheckInDay;
        uint32 currentStreak;
        uint32 bestStreak;
        uint64 totalCheckIns;
    }

    mapping(address => Status) public users;

    error AlreadyCheckedInToday();

    event CheckedIn(
        address indexed user,
        uint32 streak,
        uint32 bestStreak,
        bytes32 noteHash,
        uint64 timestamp
    );

    constructor() {}

    function checkIn(bytes32 noteHash) external {
        Status storage s = users[msg.sender];
        uint64 today = uint64(block.timestamp / 1 days);
        if (s.totalCheckIns != 0 && s.lastCheckInDay == today) revert AlreadyCheckedInToday();

        if (today > 0 && s.lastCheckInDay == today - 1) {
            s.currentStreak += 1;
        } else {
            s.currentStreak = 1;
        }
        if (s.currentStreak > s.bestStreak) {
            s.bestStreak = s.currentStreak;
        }
        s.totalCheckIns += 1;
        s.lastCheckInDay = today;

        emit CheckedIn(msg.sender, s.currentStreak, s.bestStreak, noteHash, uint64(block.timestamp));
    }

    function getStatus(address user)
        external
        view
        returns (uint64 lastCheckInDay, uint32 currentStreak, uint32 bestStreak, uint64 totalCheckIns)
    {
        Status storage s = users[user];
        return (s.lastCheckInDay, s.currentStreak, s.bestStreak, s.totalCheckIns);
    }
}
