// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title LayLog
/// @notice A record of which layer last closed which rope, so the walk knows
/// when each rope was last laid. Nothing of value moves.
contract LayLog {
    address public immutable walker;

    struct Rope {
        bytes32 mark;
        uint16 minHoursBetween;
        uint256 lastCloseTime;
        uint256 closeCount;
        address closedBy;
        bool retired;
    }

    mapping(uint256 => Rope) public ropes;
    mapping(bytes32 => uint256) public markToRope;
    uint256 public ropeCount;

    error MarkTaken();
    error BadInterval();
    error UnknownRope();
    error TooSoon(uint256 nextAt);
    error NotWalker();
    error Retired();

    event RopeAdded(uint256 indexed rope, bytes32 mark, uint16 minHoursBetween);
    event Closed(uint256 indexed rope, address indexed layer, uint256 timestamp);
    event RopeRetired(uint256 indexed rope);

    constructor(address _walker) {
        walker = _walker;
    }

    /// @notice Registers a rope with a unique mark and a minimum interval between closes.
    /// @param mark The unique mark identifying the rope.
    /// @param minHoursBetween Minimum hours between closes (1..240).
    function addRope(bytes32 mark, uint16 minHoursBetween) external {
        if (markToRope[mark] != 0) {
            revert MarkTaken();
        }
        if (minHoursBetween == 0 || minHoursBetween > 240) {
            revert BadInterval();
        }
        ropeCount += 1;
        uint256 rope = ropeCount;
        ropes[rope] = Rope({
            mark: mark,
            minHoursBetween: minHoursBetween,
            lastCloseTime: block.timestamp,
            closeCount: 0,
            closedBy: address(0),
            retired: false
        });
        markToRope[mark] = rope;
        emit RopeAdded(rope, mark, minHoursBetween);
    }

    /// @notice Closes a rope, recording the layer and time.
    /// @param rope The rope number to close.
    function close(uint256 rope) external {
        Rope storage r = ropes[rope];
        if (r.mark == bytes32(0) && r.closeCount == 0 && !r.retired) {
            revert UnknownRope();
        }
        if (r.retired) {
            revert Retired();
        }
        uint256 interval = uint256(r.minHoursBetween) * 1 hours;
        if (r.closeCount > 0 && block.timestamp < r.lastCloseTime + interval) {
            revert TooSoon(r.lastCloseTime + interval);
        }
        r.lastCloseTime = block.timestamp;
        r.closeCount += 1;
        r.closedBy = msg.sender;
        emit Closed(rope, msg.sender, block.timestamp);
    }

    /// @notice Retires a rope. Walkers only.
    /// @param rope The rope number to retire.
    function retire(uint256 rope) external {
        if (msg.sender != walker) {
            revert NotWalker();
        }
        Rope storage r = ropes[rope];
        if (r.mark == bytes32(0) && r.closeCount == 0 && !r.retired) {
            revert UnknownRope();
        }
        r.retired = true;
        emit RopeRetired(rope);
    }

    /// @notice Returns the last close timestamp of a rope.
    /// @param rope The rope number.
    /// @return The timestamp of the last close, or registration time if never closed.
    function lastClosed(uint256 rope) external view returns (uint256) {
        return ropes[rope].lastCloseTime;
    }

    /// @notice Returns the number of times a rope has been closed.
    /// @param rope The rope number.
    /// @return The close count.
    function closeCount(uint256 rope) external view returns (uint256) {
        return ropes[rope].closeCount;
    }

    /// @notice Returns the layer that most recently closed a rope.
    /// @param rope The rope number.
    /// @return The address of the most recent closing layer.
    function closedBy(uint256 rope) external view returns (address) {
        return ropes[rope].closedBy;
    }

    /// @notice Returns true once more than 6 x the interval has passed since the last close,
    /// or since registration if never closed.
    /// @param rope The rope number.
    /// @return True if the rope is slack.
    function slack(uint256 rope) external view returns (bool) {
        Rope storage r = ropes[rope];
        if (r.mark == bytes32(0) && r.closeCount == 0 && !r.retired) {
            revert UnknownRope();
        }
        uint256 interval = uint256(r.minHoursBetween) * 1 hours;
        return block.timestamp > r.lastCloseTime + 6 * interval;
    }
}
