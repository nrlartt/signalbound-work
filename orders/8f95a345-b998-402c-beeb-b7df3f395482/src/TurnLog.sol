// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title TurnLog
 * @dev A record of which member turned which wheel, so the cave knows when
 * each wheel was last handled. Nothing of value moves.
 */
contract TurnLog {
    address public immutable keeper;

    // Wheel metadata
    mapping(uint256 => bytes32) public labels;
    mapping(uint256 => uint16) public turnEveryHours;
    mapping(uint256 => bool) public retired;

    // Turn history
    mapping(uint256 => uint256) public lastTurned;
    mapping(uint256 => uint256) public turnCount;
    mapping(uint256 => address) public turnedBy;

    // Registration time for overdue calculation when never turned
    mapping(uint256 => uint256) public registeredAt;

    uint256 public wheelCount;

    // Custom errors
    error LabelTaken(bytes32 label);
    error BadInterval(uint16 hours_);
    error UnknownWheel(uint256 wheel);
    error NeverTurn(uint256 wheel);
    error TooSoon(uint256 nextAt);
    error NotKeeper(address caller);
    error Retired(uint256 wheel);

    // Events
    event WheelAdded(uint256 indexed wheel, bytes32 label, uint16 turnEveryHours);
    event Turned(uint256 indexed wheel, address indexed turner, uint256 timestamp);
    event WheelRetired(uint256 indexed wheel);

    constructor(address _keeper) {
        keeper = _keeper;
    }

    /**
     * @dev Registers a new wheel with a unique label and turn interval.
     * @param label The unique label for the wheel.
     * @return wheel The assigned wheel number starting from 1.
     */
    function addWheel(bytes32 label, uint16 turnEveryHours_) public returns (uint256 wheel) {
        if (turnEveryHours_ > 336) {
            revert BadInterval(turnEveryHours_);
        }

        // Check for duplicate label among existing wheels
        for (uint256 i = 1; i <= wheelCount; i++) {
            if (labels[i] == label) {
                revert LabelTaken(label);
            }
        }

        wheel = ++wheelCount;
        labels[wheel] = label;
        turnEveryHours[wheel] = turnEveryHours_;
        registeredAt[wheel] = block.timestamp;

        emit WheelAdded(wheel, label, turnEveryHours_);
    }

    /**
     * @dev Turns a wheel, recording the turner and timestamp.
     * @param wheel The wheel number to turn.
     */
    function turn(uint256 wheel) public {
        if (wheel == 0 || wheel > wheelCount) {
            revert UnknownWheel(wheel);
        }
        if (retired[wheel]) {
            revert Retired(wheel);
        }
        if (turnEveryHours[wheel] == 0) {
            revert NeverTurn(wheel);
        }

        uint256 interval = turnEveryHours[wheel];
        uint256 intervalSeconds = uint256(interval) * 1 hours;

        if (lastTurned[wheel] != 0) {
            uint256 nextAt = lastTurned[wheel] + intervalSeconds;
            if (block.timestamp < nextAt) {
                revert TooSoon(nextAt);
            }
        }

        lastTurned[wheel] = block.timestamp;
        turnCount[wheel] += 1;
        turnedBy[wheel] = msg.sender;

        emit Turned(wheel, msg.sender, block.timestamp);
    }

    /**
     * @dev Retires a wheel. Keeper only.
     * @param wheel The wheel number to retire.
     */
    function retire(uint256 wheel) public {
        if (msg.sender != keeper) {
            revert NotKeeper(msg.sender);
        }
        if (wheel == 0 || wheel > wheelCount) {
            revert UnknownWheel(wheel);
        }
        retired[wheel] = true;

        emit WheelRetired(wheel);
    }

    /**
     * @dev Returns true when more than 2 x the interval has passed since the
     * last turn, or since registration if never turned.
     * @param wheel The wheel number to check.
     * @return overdue True if the wheel is overdue for turning.
     */
    function overdue(uint256 wheel) public view returns (bool) {
        if (wheel == 0 || wheel > wheelCount) {
            revert UnknownWheel(wheel);
        }
        if (retired[wheel]) {
            revert Retired(wheel);
        }

        uint256 interval = turnEveryHours[wheel];
        if (interval == 0) {
            return false;
        }

        uint256 intervalSeconds = uint256(interval) * 1 hours;
        uint256 since = lastTurned[wheel] != 0
            ? block.timestamp - lastTurned[wheel]
            : block.timestamp - registeredAt[wheel];

        return since > 2 * intervalSeconds;
    }
}