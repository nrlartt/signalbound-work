// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract BenchLocker {
    address public immutable shopSteward;

    struct Locker {
        bool exists;
        uint16 maxWeightGrams;
        address holder;
        uint16 movementGrams;
    }

    mapping(uint8 => Locker) public lockers;
    uint256 private _totalLockers;

    error NotShopSteward();
    error BadLocker();
    error BadWeight();
    error LockerExists();
    error NoSuchLocker();
    error LockerInUse();
    error TooHeavy();
    error NotHolderOrSteward();
    error LockerIdle();

    event LockerAdded(uint8 indexed lockerId, uint16 maxWeightGrams);
    event CheckedOut(uint8 indexed lockerId, address indexed maker, uint16 movementGrams);
    event Returned(uint8 indexed lockerId, address indexed by);

    constructor() {
        shopSteward = msg.sender;
    }

    function addLocker(uint8 lockerId, uint16 maxWeightGrams) external {
        if (msg.sender != shopSteward) revert NotShopSteward();
        if (lockerId < 1 || lockerId > 20) revert BadLocker();
        if (maxWeightGrams < 100 || maxWeightGrams > 5000) revert BadWeight();
        if (lockers[lockerId].exists) revert LockerExists();

        lockers[lockerId] = Locker({
            exists: true,
            maxWeightGrams: maxWeightGrams,
            holder: address(0),
            movementGrams: 0
        });
        _totalLockers += 1;

        emit LockerAdded(lockerId, maxWeightGrams);
    }

    function checkOut(uint8 lockerId, uint16 movementGrams) external {
        Locker storage l = lockers[lockerId];
        if (!l.exists) revert NoSuchLocker();
        if (l.holder != address(0)) revert LockerInUse();
        if (movementGrams == 0 || movementGrams > l.maxWeightGrams) revert TooHeavy();

        l.holder = msg.sender;
        l.movementGrams = movementGrams;

        emit CheckedOut(lockerId, msg.sender, movementGrams);
    }

    function returnLocker(uint8 lockerId) external {
        Locker storage l = lockers[lockerId];
        if (!l.exists) revert NoSuchLocker();
        if (l.holder == address(0)) revert LockerIdle();
        if (msg.sender != l.holder && msg.sender != shopSteward) revert NotHolderOrSteward();

        l.holder = address(0);
        l.movementGrams = 0;

        emit Returned(lockerId, msg.sender);
    }

    function lockerOf(uint8 lockerId) external view returns (bool exists, uint16 maxWeightGrams, address holder, uint16 movementGrams) {
        Locker storage l = lockers[lockerId];
        return (l.exists, l.maxWeightGrams, l.holder, l.movementGrams);
    }

    function idleLockerCount() external view returns (uint256) {
        uint256 count = 0;
        for (uint8 i = 1; i <= 20; i++) {
            Locker storage l = lockers[i];
            if (l.exists && l.holder == address(0)) {
                count += 1;
            }
        }
        return count;
    }

    function totalLockers() external view returns (uint256) {
        return _totalLockers;
    }
}