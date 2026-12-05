// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title FeedTally
 * @dev Records how many grams of food each bird receives per UTC day.
 * Never touches ETH. Ownership transfers in two steps.
 */
contract FeedTally {
    // Days are measured in UTC: day = block.timestamp / 86400
    uint256 public constant DAY_SECONDS = 86400;

    // Owner state
    address public owner;
    address public pendingOwner;

    // Per-bird daily cap in grams
    mapping(uint16 => uint32) public caps;

    // Per-bird, per-day totals: key = (bird << 32) | day
    mapping(uint64 => uint32) public dailyTotals;

    // Custom errors
    error NotOwner();
    error NoCap();
    error ZeroGrams();
    error CapExceeded(uint32 remaining);
    error NotPending();

    // Events
    event CapSet(uint16 indexed bird, uint32 gramsPerDay);
    event Fed(uint16 indexed bird, uint32 indexed day, uint32 grams, address by);
    event OwnershipTransferStarted(address indexed from, address indexed to);
    event OwnershipTransferred(address indexed from, address indexed to);

    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert NotOwner();
        }
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @dev Sets a bird's daily cap. Owner-only. A cap of 0 means the bird cannot be fed.
     * @param bird The bird identifier.
     * @param gramsPerDay The daily cap in grams.
     */
    function setCap(uint16 bird, uint32 gramsPerDay) external onlyOwner {
        caps[bird] = gramsPerDay;
        emit CapSet(bird, gramsPerDay);
    }

    /**
     * @dev Feeds a bird. Anyone may call. Adds grams to the bird's total for the current day.
     * Reverts ZeroGrams for 0 grams, NoCap when cap is 0, or CapExceeded when the day's total would pass the cap.
     * @param bird The bird identifier.
     * @param grams The grams of food to record.
     */
    function feed(uint16 bird, uint32 grams) external {
        if (grams == 0) {
            revert ZeroGrams();
        }

        uint32 cap = caps[bird];
        if (cap == 0) {
            revert NoCap();
        }

        uint32 day = uint32(block.timestamp / DAY_SECONDS);
        uint64 key = (uint64(bird) << 32) | uint64(day);

        uint32 current = dailyTotals[key];
        uint32 remaining = cap - current;

        if (grams > remaining) {
            revert CapExceeded(remaining);
        }

        dailyTotals[key] = current + grams;
        emit Fed(bird, day, grams, msg.sender);
    }

    /**
     * @dev Returns the total grams fed to a bird on a given day.
     * @param bird The bird identifier.
     * @param day The UTC day (block.timestamp / 86400).
     * @return total The grams fed on that day.
     */
    function fedOn(uint16 bird, uint32 day) external view returns (uint32) {
        uint64 key = (uint64(bird) << 32) | uint64(day);
        return dailyTotals[key];
    }

    /**
     * @dev Returns the total grams fed to a bird today.
     * @param bird The bird identifier.
     * @return total The grams fed today.
     */
    function fedToday(uint16 bird) external view returns (uint32) {
        uint32 day = uint32(block.timestamp / DAY_SECONDS);
        uint64 key = (uint64(bird) << 32) | uint64(day);
        return dailyTotals[key];
    }

    /**
     * @dev Returns the remaining grams available for a bird today.
     * @param bird The bird identifier.
     * @return remaining The cap minus today's total.
     */
    function remainingToday(uint16 bird) external view returns (uint32) {
        uint32 cap = caps[bird];
        uint32 day = uint32(block.timestamp / DAY_SECONDS);
        uint64 key = (uint64(bird) << 32) | uint64(day);
        uint32 current = dailyTotals[key];
        if (current > cap) {
            return 0;
        }
        return cap - current;
    }

    /**
     * @dev Step 1 of ownership transfer: owner records a pending owner.
     * @param next The address that will become the new owner.
     */
    function transferOwnership(address next) external onlyOwner {
        pendingOwner = next;
        emit OwnershipTransferStarted(owner, next);
    }

    /**
     * @dev Step 2 of ownership transfer: pending owner accepts and becomes owner.
     */
    function acceptOwnership() external {
        if (msg.sender != pendingOwner) {
            revert NotPending();
        }
        address oldOwner = owner;
        owner = msg.sender;
        pendingOwner = address(0);
        emit OwnershipTransferred(oldOwner, owner);
    }
}