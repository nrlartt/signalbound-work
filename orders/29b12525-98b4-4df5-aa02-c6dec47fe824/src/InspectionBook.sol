// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title InspectionBook
 * @dev Hands out inspection appointments for seven hives during one open season.
 * Never holds or moves value.
 *
 * Rules:
 * - Each hive may have one booking per season.
 * - Each member may hold at most two bookings per season.
 * - Only the beekeeper may start and end a season.
 * - A season may not be started while another is running.
 * - Bookings from a previous season no longer count after endSeason().
 */
contract InspectionBook {
    address public immutable beekeeper;
    uint256 public seasonEndsAt;
    uint32 public season;
    bool public running;

    // hive -> (member address, season when booked). 0 address = free.
    mapping(uint8 => address) public bookedByHive;
    mapping(uint8 => uint32) public bookedBySeason;
    // member -> (count, season when count was last reset)
    mapping(address => uint8) public bookingsOfCount;
    mapping(address => uint32) public bookingsOfSeason;

    error SeasonRunning();
    error NoSuchHive();
    error HiveTaken();
    error MemberLimit();
    error SeasonOver();
    error NotYours();
    error NotBeekeeper();

    event BookingMade(uint32 indexed season, uint8 indexed hive, address indexed member);
    event BookingCancelled(uint32 indexed season, uint8 indexed hive, address indexed member);

    constructor(address _beekeeper) {
        beekeeper = _beekeeper;
    }

    /**
     * @dev Starts a new season ending at endsAt. Beekeeper only.
     * @param endsAt Unix timestamp when the season ends; must be in the future.
     */
    function startSeason(uint64 endsAt) external {
        if (msg.sender != beekeeper) {
            revert NotBeekeeper();
        }
        if (running) {
            revert SeasonRunning();
        }
        if (uint256(endsAt) <= block.timestamp) {
            revert SeasonOver();
        }
        season += 1;
        running = true;
        seasonEndsAt = uint256(endsAt);
    }

    /**
     * @dev Books hive for the caller in the current season.
     * @param hive Hive number 1..7.
     */
    function book(uint8 hive) external {
        if (hive == 0 || hive > 7) {
            revert NoSuchHive();
        }
        if (!running) {
            revert SeasonOver();
        }
        if (block.timestamp >= seasonEndsAt) {
            revert SeasonOver();
        }
        if (bookedByHive[hive] != address(0) && bookedBySeason[hive] == season) {
            revert HiveTaken();
        }
        if (bookingsOfSeason[msg.sender] != season) {
            bookingsOfCount[msg.sender] = 0;
            bookingsOfSeason[msg.sender] = season;
        }
        if (bookingsOfCount[msg.sender] >= 2) {
            revert MemberLimit();
        }
        bookedByHive[hive] = msg.sender;
        bookedBySeason[hive] = season;
        bookingsOfCount[msg.sender] += 1;
        emit BookingMade(season, hive, msg.sender);
    }

    /**
     * @dev Cancels the caller's booking on hive. Only the booker may cancel.
     * @param hive Hive number 1..7.
     */
    function cancel(uint8 hive) external {
        if (hive == 0 || hive > 7) {
            revert NoSuchHive();
        }
        if (!running) {
            revert SeasonOver();
        }
        if (bookedByHive[hive] != msg.sender || bookedBySeason[hive] != season) {
            revert NotYours();
        }
        bookedByHive[hive] = address(0);
        bookedBySeason[hive] = 0;
        if (bookingsOfSeason[msg.sender] == season) {
            bookingsOfCount[msg.sender] -= 1;
        }
        emit BookingCancelled(season, hive, msg.sender);
    }

    /**
     * @dev Ends the current season. Beekeeper only. Clears the running flag
     * so a new season can start; old bookings no longer count because the
     * season counter advances on the next startSeason().
     */
    function endSeason() external {
        if (msg.sender != beekeeper) {
            revert NotBeekeeper();
        }
        running = false;
    }

    /**
     * @dev Returns the member who booked hive in the current season, or address(0).
     * @param hive Hive number 1..7.
     */
    function bookedBy(uint8 hive) external view returns (address) {
        if (bookedBySeason[hive] != season) {
            return address(0);
        }
        return bookedByHive[hive];
    }

    /**
     * @dev Returns the number of bookings the member holds in the current season.
     * @param member Member address.
     */
    function bookingsOf(address member) external view returns (uint8) {
        if (bookingsOfSeason[member] != season) {
            return 0;
        }
        return bookingsOfCount[member];
    }
}
