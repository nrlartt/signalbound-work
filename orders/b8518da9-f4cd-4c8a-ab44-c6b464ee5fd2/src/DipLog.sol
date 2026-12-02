// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title DipLog
 * @dev A record of which worker last dipped which mould, so the mill knows
 * when each mould was used. Nothing of value moves.
 */
contract DipLog {
    address public immutable steward;

    // Mould registry
    mapping(uint256 => bytes32) public marks;
    mapping(uint256 => uint16) public intervals;
    mapping(uint256 => bool) public retired;
    mapping(uint256 => bool) public exists;

    // Dip history
    mapping(uint256 => uint256) public lastDipped;
    mapping(uint256 => uint256) public dipCount;
    mapping(uint256 => address) public dippedBy;

    uint256 public mouldCount;

    // Custom errors
    error MarkTaken(bytes32 mark);
    error BadInterval(uint16 interval);
    error UnknownMould(uint256 mould);
    error TooSoon(uint256 nextAt);
    error Retired(uint256 mould);
    error NotSteward(address caller);

    // Events
    event MouldAdded(uint256 indexed mould, bytes32 mark, uint16 minHoursBetween);
    event Dipped(uint256 indexed mould, address indexed worker, uint256 timestamp);
    event MouldRetired(uint256 indexed mould);

    constructor(address _steward) {
        steward = _steward;
    }

    /**
     * @dev Register a new mould. Callable only by the steward.
     * @param mark Unique identifier for the mould.
     * @param minHoursBetween Minimum hours between dips (1..180).
     */
    function addMould(bytes32 mark, uint16 minHoursBetween) external {
        if (msg.sender != steward) {
            revert NotSteward(msg.sender);
        }
        if (minHoursBetween < 1 || minHoursBetween > 180) {
            revert BadInterval(minHoursBetween);
        }

        uint256 mouldId = mouldCount + 1;

        for (uint256 i = 1; i <= mouldCount; i++) {
            if (exists[i] && marks[i] == mark) {
                revert MarkTaken(mark);
            }
        }

        mouldCount = mouldId;
        exists[mouldId] = true;
        marks[mouldId] = mark;
        intervals[mouldId] = minHoursBetween;
        lastDipped[mouldId] = block.timestamp;
        dipCount[mouldId] = 0;
        dippedBy[mouldId] = address(0);

        emit MouldAdded(mouldId, mark, minHoursBetween);
    }

    /**
     * @dev Dip a mould. Anyone may call; the first dip is always allowed.
     * @param mould The mould number to dip.
     */
    function dip(uint256 mould) external {
        if (!exists[mould]) {
            revert UnknownMould(mould);
        }
        if (retired[mould]) {
            revert Retired(mould);
        }

        uint16 interval = intervals[mould];
        uint256 last = lastDipped[mould];

        if (dipCount[mould] > 0) {
            uint256 nextAt = last + (uint256(interval) * 1 hours);
            if (block.timestamp < nextAt) {
                revert TooSoon(nextAt);
            }
        }

        lastDipped[mould] = block.timestamp;
        dipCount[mould] += 1;
        dippedBy[mould] = msg.sender;

        emit Dipped(mould, msg.sender, block.timestamp);
    }

    /**
     * @dev Retire a mould. Steward only.
     * @param mould The mould number to retire.
     */
    function retire(uint256 mould) external {
        if (msg.sender != steward) {
            revert NotSteward(msg.sender);
        }
        if (!exists[mould]) {
            revert UnknownMould(mould);
        }
        retired[mould] = true;
        emit MouldRetired(mould);
    }

    /**
     * @dev Check if a mould is stale: more than 4 x interval since last dip
     * (or since registration if never dipped).
     * @param mould The mould number to check.
     * @return true if stale.
     */
    function stale(uint256 mould) public view returns (bool) {
        if (!exists[mould]) {
            revert UnknownMould(mould);
        }
        uint256 last = lastDipped[mould];
        uint256 threshold = last + (uint256(intervals[mould]) * 4 hours);
        return block.timestamp > threshold;
    }
}