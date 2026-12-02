// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title RateLog
 * Records which regulator last timed which movement, so the workshop
 * knows when each clock was last rated. Nothing of value moves.
 */
contract RateLog {
    error NotKeeper();
    error MarkTaken();
    error BadInterval();
    error UnknownMovement();
    error TooSoon(uint256 nextAt);
    error Retired();

    event MovementAdded(uint256 indexed movement, bytes32 indexed mark, uint16 minHoursBetween);
    event Rated(uint256 indexed movement, address indexed regulator, uint256 indexed at);
    event MovementRetired(uint256 indexed movement);

    address public keeper;

    struct Movement {
        bytes32 mark;
        uint16 minHoursBetween;
        uint256 registeredAt;
        uint256 lastRated;
        uint256 rateCount;
        address ratedBy;
        bool retired;
    }

    mapping(uint256 => Movement) public movements;
    mapping(bytes32 => uint256) public markToMovement;
    uint256 public movementCount;

    constructor(address _keeper) {
        keeper = _keeper;
    }

    function addMovement(bytes32 mark, uint16 minHoursBetween) external returns (uint256 movement) {
        if (msg.sender != keeper) {
            revert NotKeeper();
        }
        if (minHoursBetween == 0 || minHoursBetween > 336) {
            revert BadInterval();
        }
        if (markToMovement[mark] != 0) {
            revert MarkTaken();
        }

        movement = ++movementCount;
        movements[movement] = Movement({
            mark: mark,
            minHoursBetween: minHoursBetween,
            registeredAt: block.timestamp,
            lastRated: 0,
            rateCount: 0,
            ratedBy: address(0),
            retired: false
        });
        markToMovement[mark] = movement;

        emit MovementAdded(movement, mark, minHoursBetween);
    }

    function rate(uint256 movement) external {
        Movement storage m = movements[movement];
        if (m.mark == bytes32(0) && m.registeredAt == 0 && movement != 0) {
            revert UnknownMovement();
        }
        if (m.retired) {
            revert Retired();
        }
        if (m.rateCount > 0) {
            uint256 minIntervalSeconds = uint256(m.minHoursBetween) * 3600;
            uint256 nextAt = m.lastRated + minIntervalSeconds;
            if (block.timestamp < nextAt) {
                revert TooSoon(nextAt);
            }
        }

        m.lastRated = block.timestamp;
        m.rateCount += 1;
        m.ratedBy = msg.sender;

        emit Rated(movement, msg.sender, block.timestamp);
    }

    function retire(uint256 movement) external {
        if (msg.sender != keeper) {
            revert NotKeeper();
        }
        Movement storage m = movements[movement];
        if (m.mark == bytes32(0) && m.registeredAt == 0 && movement != 0) {
            revert UnknownMovement();
        }
        m.retired = true;
        emit MovementRetired(movement);
    }

    function lastRated(uint256 movement) external view returns (uint256) {
        return movements[movement].lastRated;
    }

    function rateCount(uint256 movement) external view returns (uint256) {
        return movements[movement].rateCount;
    }

    function ratedBy(uint256 movement) external view returns (address) {
        return movements[movement].ratedBy;
    }

    function neglected(uint256 movement) external view returns (bool) {
        Movement storage m = movements[movement];
        if (m.mark == bytes32(0) && m.registeredAt == 0 && movement != 0) {
            revert UnknownMovement();
        }
        uint256 base = m.rateCount > 0 ? m.lastRated : m.registeredAt;
        uint256 threshold = uint256(m.minHoursBetween) * 5 * 3600;
        return block.timestamp > base + threshold;
    }
}
