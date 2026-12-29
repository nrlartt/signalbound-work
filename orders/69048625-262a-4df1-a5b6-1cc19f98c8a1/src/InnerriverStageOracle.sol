// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract InnerriverStageOracle {
    uint256 public constant QUORUM = 3;
    uint256 public constant REPORTERS = 5;
    uint256 public constant ROUND_DURATION = 1 hours;
    uint256 public constant STALENESS = 3 hours;
    uint256 public constant MAX_ROUNDS = 12;
    int256 public constant DISCORDANCE = 80;

    address public maintainer;
    address[5] public reporters;

    struct Round {
        uint256 startTime;
        bool finalized;
        int256 median;
        uint256 count;
        mapping(address => int256) readings;
        mapping(address => bool) reported;
    }

    uint256 public roundCount;
    mapping(uint256 => Round) internal rounds;
    mapping(address => uint256) public discordantStreak;
    mapping(address => bool) public suspended;

    error NotMaintainer();
    error NotReporter();
    error Suspended();
    error AlreadyReported();
    error RoundClosed();
    error NoFinalizedRound();
    error Stale();
    error TooManyRounds();
    error InvalidRounds();

    event RoundOpened(uint256 indexed roundId, uint256 startTime);
    event ReadingPosted(uint256 indexed roundId, address indexed reporter, int256 value);
    event RoundFinalized(uint256 indexed roundId, int256 median);
    event Discordant(uint256 indexed roundId, address indexed reporter);
    event SuspendedReporter(address indexed reporter);
    event Reinstated(address indexed reporter);

    constructor(address[5] memory _reporters) {
        maintainer = msg.sender;
        for (uint256 i = 0; i < 5; i++) reporters[i] = _reporters[i];
        _openRound(0);
    }

    modifier onlyMaintainer() {
        if (msg.sender != maintainer) revert NotMaintainer();
        _;
    }

    function _openRound(uint256 id) internal {
        rounds[id].startTime = block.timestamp;
        emit RoundOpened(id, block.timestamp);
    }

    function currentRound() public view returns (uint256) {
        return roundCount;
    }

    function postReading(int256 value) external {
        if (suspended[msg.sender]) revert Suspended();
        bool isReporter = false;
        for (uint256 i = 0; i < 5; i++) if (reporters[i] == msg.sender) { isReporter = true; break; }
        if (!isReporter) revert NotReporter();
        Round storage r = rounds[roundCount];
        if (r.finalized) revert RoundClosed();
        if (block.timestamp >= r.startTime + ROUND_DURATION) {
            _finalize(roundCount);
            roundCount++;
            _openRound(roundCount);
            r = rounds[roundCount];
        }
        if (r.reported[msg.sender]) revert AlreadyReported();
        r.readings[msg.sender] = value;
        r.reported[msg.sender] = true;
        r.count++;
        emit ReadingPosted(roundCount, msg.sender, value);
        if (r.count >= QUORUM) _finalize(roundCount);
    }

    function _finalize(uint256 id) internal {
        Round storage r = rounds[id];
        if (r.finalized) return;
        // collect readings
        int256[5] memory vals;
        uint256 n = 0;
        for (uint256 i = 0; i < 5; i++) {
            address rep = reporters[i];
            if (r.reported[rep]) { vals[n] = r.readings[rep]; n++; }
        }
        // median of n
        // sort copy
        int256[5] memory s = vals;
        for (uint256 i = 0; i < n; i++)
            for (uint256 j = i+1; j < n; j++)
                if (s[j] < s[i]) { int256 t = s[i]; s[i] = s[j]; s[j] = t; }
        int256 med;
        if (n == 0) med = 0;
        else if (n % 2 == 1) med = s[n/2];
        else med = (s[n/2 - 1] + s[n/2]) / 2;
        r.median = med;
        r.finalized = true;
        // discordance
        for (uint256 i = 0; i < 5; i++) {
            address rep = reporters[i];
            if (!r.reported[rep]) continue;
            int256 diff = r.readings[rep] - med;
            if (diff < 0) diff = -diff;
            if (diff > DISCORDANCE) {
                emit Discordant(id, rep);
                discordantStreak[rep]++;
                if (discordantStreak[rep] >= 3) {
                    suspended[rep] = true;
                    emit SuspendedReporter(rep);
                }
            } else {
                discordantStreak[rep] = 0;
            }
        }
        emit RoundFinalized(id, med);
        if (id == roundCount && r.count >= QUORUM) {
            // advance round
            roundCount++;
            _openRound(roundCount);
        }
    }

    function finalizeRound() external {
        Round storage r = rounds[roundCount];
        if (r.finalized) return;
        if (block.timestamp < r.startTime + ROUND_DURATION) revert RoundClosed();
        _finalize(roundCount);
        roundCount++;
        _openRound(roundCount);
    }

    function latestStage() external view returns (int256) {
        // find latest finalized round
        uint256 id = roundCount;
        // search backwards
        for (uint256 i = 0; i <= roundCount + 1; i++) {
            if (id == 0 && !rounds[0].finalized) { /* */ }
        }
        // simpler: check roundCount-1 if finalized else roundCount
        uint256 target = roundCount;
        if (!rounds[target].finalized) {
            if (target == 0) revert NoFinalizedRound();
            target--;
        }
        if (!rounds[target].finalized) revert NoFinalizedRound();
        if (block.timestamp - rounds[target].startTime > STALENESS) revert Stale();
        return rounds[target].median;
    }

    function meanStage(uint256 rounds_) external view returns (int256) {
        if (rounds_ == 0 || rounds_ > MAX_ROUNDS) revert InvalidRounds();
        // collect last `rounds_` finalized rounds
        int256 sum = 0;
        uint256 collected = 0;
        uint256 id = roundCount;
        // include current if finalized
        while (collected < rounds_ && id <= roundCount + MAX_ROUNDS) {
            if (id > roundCount + MAX_ROUNDS) break;
            if (rounds[id].finalized) {
                sum += rounds[id].median;
                collected++;
            }
            if (id == 0) break;
            id--;
        }
        if (collected == 0) revert NoFinalizedRound();
        return sum / int256(collected);
    }

    function reinstate(address reporter) external onlyMaintainer {
        suspended[reporter] = false;
        discordantStreak[reporter] = 0;
        emit Reinstated(reporter);
    }
}
