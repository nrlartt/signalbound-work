// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ShaftDepthOracle
/// @notice Tracks water depth in centimetres in a stepwell shaft using a 3-reporter round.
/// @dev Trust boundary: only the three constructor-configured reporters may submit readings.
///      Each reporter may submit once per round. A round finalizes at the average (rounded down)
///      of two readings when they differ by at most 20 cm, or at the median of three when they
///      differ by more. The admin may cancel any unfinished round. Readers must use getFresh()
///      to avoid consuming a value older than one day or an unset feed.
contract ShaftDepthOracle {
    address public admin;
    address[3] public reporters;

    error NotAdmin();
    error NotReporter();
    error DuplicateSubmission();
    error RoundFinalized();
    error Stale();

    event ReadingSubmitted(address indexed reporter, uint256 round, uint256 depth);
    event RoundFinalizedEvent(uint256 round, uint256 depth, uint256 timestamp);
    event RoundCancelled(uint256 round);

    struct Round {
        uint256[3] depths;
        bool[3] submitted;
        uint256 count;
        bool finalized;
    }

    uint256 public currentRound;
    mapping(uint256 => Round) public rounds;

    uint256 public latestDepth;
    uint256 public latestTimestamp;

    /// @param admin_ The administrator who may cancel unfinished rounds.
    /// @param reporters_ The three authorized reporter addresses.
    constructor(address admin_, address[3] memory reporters_) {
        admin = admin_;
        for (uint256 i = 0; i < 3; i++) {
            reporters[i] = reporters_[i];
        }
    }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    function _reporterIndex(address r) internal view returns (uint256) {
        for (uint256 i = 0; i < 3; i++) {
            if (reporters[i] == r) return i;
        }
        revert NotReporter();
    }

    /// @notice Submit a depth reading (cm) for the current round.
    /// @param depth The measured water depth in centimetres.
    function submit(uint256 depth) external {
        uint256 idx = _reporterIndex(msg.sender);
        Round storage rnd = rounds[currentRound];
        if (rnd.finalized) revert RoundFinalized();
        if (rnd.submitted[idx]) revert DuplicateSubmission();
        rnd.depths[idx] = depth;
        rnd.submitted[idx] = true;
        rnd.count++;
        emit ReadingSubmitted(msg.sender, currentRound, depth);

        if (rnd.count == 2) {
            uint256[2] memory vals;
            uint256 vi = 0;
            for (uint256 i = 0; i < 3; i++) {
                if (rnd.submitted[i]) {
                    vals[vi++] = rnd.depths[i];
                }
            }
            uint256 a = vals[0];
            uint256 b = vals[1];
            uint256 diff = a > b ? a - b : b - a;
            if (diff <= 20) {
                uint256 avg = (a + b) / 2;
                _finalize(avg);
            }
        } else if (rnd.count == 3) {
            uint256[3] memory vals;
            uint256 vi = 0;
            for (uint256 i = 0; i < 3; i++) {
                if (rnd.submitted[i]) {
                    vals[vi++] = rnd.depths[i];
                }
            }
            uint256 x = vals[0];
            uint256 y = vals[1];
            uint256 z = vals[2];
            uint256 median;
            if ((x <= y && y <= z) || (z <= y && y <= x)) {
                median = y;
            } else if ((y <= x && x <= z) || (z <= x && x <= y)) {
                median = x;
            } else {
                median = z;
            }
            _finalize(median);
        }
    }

    function _finalize(uint256 depth) internal {
        Round storage rnd = rounds[currentRound];
        rnd.finalized = true;
        latestDepth = depth;
        latestTimestamp = block.timestamp;
        emit RoundFinalizedEvent(currentRound, depth, block.timestamp);
        currentRound++;
    }

    /// @notice Cancel the current unfinished round. May be called even if no submissions exist.
    function cancelRound() external onlyAdmin {
        Round storage rnd = rounds[currentRound];
        if (rnd.finalized) revert RoundFinalized();
        emit RoundCancelled(currentRound);
        currentRound++;
    }

    /// @notice Returns the latest finalized depth and its timestamp.
    /// @return depth The latest finalized depth in centimetres.
    /// @return timestamp The block timestamp when the latest depth was finalized.
    function getLatest() external view returns (uint256 depth, uint256 timestamp) {
        return (latestDepth, latestTimestamp);
    }

    /// @notice Returns the latest finalized depth, reverting if unset or older than one day.
    /// @return depth The latest finalized depth in centimetres.
    function getFresh() external view returns (uint256 depth) {
        if (latestTimestamp == 0) revert Stale();
        if (block.timestamp - latestTimestamp > 1 days) revert Stale();
        return latestDepth;
    }
}
