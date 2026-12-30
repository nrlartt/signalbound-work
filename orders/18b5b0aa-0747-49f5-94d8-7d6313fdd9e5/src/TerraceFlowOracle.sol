// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TerraceFlowOracle {
    address public admin;
    address[5] public reporters;

    struct Round {
        uint256[3] readings;
        address[3] submitters;
        uint256 count;
        bool finalized;
        uint256 value;
        uint256 timestamp;
    }

    uint256 public currentRound;
    mapping(uint256 => Round) public rounds;

    uint256 public latestValue;
    uint256 public latestRound;
    uint256 public latestTimestamp;
    bool public hasLatest;

    error NotAdmin();
    error NotReporter();
    error InvalidReading();
    error AlreadySubmitted();
    error RoundFinalized();
    error RoundNotFound();

    event ReadingSubmitted(uint256 indexed round, address indexed reporter, uint256 value);
    event RoundFinalizedEvent(uint256 indexed round, uint256 value, uint256 timestamp);
    event RoundOpened(uint256 indexed round);

    constructor(address admin_, address[5] memory reporters_) {
        admin = admin_;
        for (uint256 i = 0; i < 5; i++) {
            reporters[i] = reporters_[i];
        }
        currentRound = 1;
        emit RoundOpened(1);
    }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    function isReporter(address a) public view returns (bool) {
        for (uint256 i = 0; i < 5; i++) {
            if (reporters[i] == a) return true;
        }
        return false;
    }

    function submitReading(uint256 round, uint256 value) external {
        if (!isReporter(msg.sender)) revert NotReporter();
        if (value > 100000) revert InvalidReading();
        if (round != currentRound) revert RoundNotFound();
        Round storage r = rounds[round];
        if (r.finalized) revert RoundFinalized();
        for (uint256 i = 0; i < r.count; i++) {
            if (r.submitters[i] == msg.sender) revert AlreadySubmitted();
        }
        r.readings[r.count] = value;
        r.submitters[r.count] = msg.sender;
        r.count++;
        emit ReadingSubmitted(round, msg.sender, value);
        if (r.count == 3) {
            // median of three
            uint256 a = r.readings[0];
            uint256 b = r.readings[1];
            uint256 c = r.readings[2];
            uint256 med;
            if ((a <= b && b <= c) || (c <= b && b <= a)) med = b;
            else if ((b <= a && a <= c) || (c <= a && a <= b)) med = a;
            else med = c;
            r.value = med;
            r.timestamp = block.timestamp;
            r.finalized = true;
            latestValue = med;
            latestRound = round;
            latestTimestamp = block.timestamp;
            hasLatest = true;
            emit RoundFinalizedEvent(round, med, block.timestamp);
        }
    }

    function openNextRound() external onlyAdmin {
        currentRound++;
        emit RoundOpened(currentRound);
    }

    function getLatest() external view returns (uint256 value, uint256 round, uint256 timestamp) {
        if (!hasLatest) revert RoundNotFound();
        return (latestValue, latestRound, latestTimestamp);
    }

    function isStale(uint256 maxAge) external view returns (bool) {
        if (!hasLatest) return true;
        return block.timestamp - latestTimestamp > maxAge;
    }
}
