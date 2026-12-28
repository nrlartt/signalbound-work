// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract DomeShowLedger {
    address public domeDirector;

    struct Show {
        bytes8 showCode;
        uint16 audienceCount;
        uint16 durationMin;
        address presenter;
        uint64 startedAt;
    }

    Show[] private shows;

    error ZeroShowCode();
    error TooManyVisitors();
    error InvalidDuration();

    event ShowLogged(uint256 indexed idx, bytes8 indexed showCode, uint16 audienceCount);

    constructor() {
        domeDirector = msg.sender;
    }

    function logShow(bytes8 showCode, uint16 audienceCount, uint16 durationMin) external {
        if (showCode == bytes8(0)) revert ZeroShowCode();
        if (audienceCount > 600) revert TooManyVisitors();
        if (durationMin < 20 || durationMin > 180) revert InvalidDuration();
        shows.push(Show({
            showCode: showCode,
            audienceCount: audienceCount,
            durationMin: durationMin,
            presenter: msg.sender,
            startedAt: uint64(block.timestamp)
        }));
        emit ShowLogged(shows.length - 1, showCode, audienceCount);
    }

    function showCount() external view returns (uint256) {
        return shows.length;
    }

    function getShow(uint256 idx) external view returns (Show memory) {
        return shows[idx];
    }
}
