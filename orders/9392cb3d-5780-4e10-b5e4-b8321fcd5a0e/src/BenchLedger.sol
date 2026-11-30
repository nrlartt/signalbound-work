// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title BenchLedger
 * @dev Tracks who is working at which of six numbered bench stations.
 * No ETH or tokens are involved.
 */
contract BenchLedger {
    address public immutable warden;

    // Station index 0 is unused; stations 1..6 hold the occupant address.
    address[7] private _stations;
    mapping(address => uint8) private _stationOf;
    mapping(address => uint256) private _minutesOf;
    mapping(address => uint256) private _claimTime;

    error NoStation();
    error StationBusy();
    error AlreadySeated();
    error NotSeated();
    error NotWarden();

    event Seated(address indexed user, uint8 indexed station);
    event Left(address indexed user, uint8 indexed station, uint256 minutesSpent);
    event Evicted(uint8 indexed station, address indexed user);

    constructor(address _warden) {
        require(_warden != address(0), "warden cannot be zero");
        warden = _warden;
    }

    /**
     * @dev Claim a free bench station for the caller.
     * @param s Station number 1..6.
     */
    function claimStation(uint8 s) external {
        if (s < 1 || s > 6) {
            revert NoStation();
        }
        if (_stations[s] != address(0)) {
            revert StationBusy();
        }
        if (_stationOf[msg.sender] != 0) {
            revert AlreadySeated();
        }
        _stations[s] = msg.sender;
        _stationOf[msg.sender] = s;
        _claimTime[msg.sender] = block.timestamp;
        emit Seated(msg.sender, s);
    }

    /**
     * @dev Free the caller's station and credit whole minutes spent.
     */
    function leaveStation() external {
        uint8 s = _stationOf[msg.sender];
        if (s == 0) {
            revert NotSeated();
        }
        uint256 elapsed = block.timestamp - _claimTime[msg.sender];
        uint256 minutesSpent = elapsed / 60;
        _minutesOf[msg.sender] += minutesSpent;
        _stations[s] = address(0);
        _stationOf[msg.sender] = 0;
        _claimTime[msg.sender] = 0;
        emit Left(msg.sender, s, minutesSpent);
    }

    /**
     * @dev Warden frees station s without crediting minutes.
     * @param s Station number 1..6.
     */
    function evict(uint8 s) external {
        if (msg.sender != warden) {
            revert NotWarden();
        }
        if (s < 1 || s > 6) {
            revert NoStation();
        }
        address user = _stations[s];
        if (user == address(0)) {
            revert NotSeated();
        }
        _stations[s] = address(0);
        _stationOf[user] = 0;
        _claimTime[user] = 0;
        emit Evicted(s, user);
    }

    /**
     * @dev Returns the occupant of station s.
     * @param s Station number 1..6.
     * @return Occupant address, zero if free.
     */
    function occupant(uint8 s) external view returns (address) {
        if (s < 1 || s > 6) {
            revert NoStation();
        }
        return _stations[s];
    }

    /**
     * @dev Returns the station number occupied by user, or 0 if none.
     * @param user Address to look up.
     * @return Station number 1..6, or 0.
     */
    function stationOf(address user) external view returns (uint8) {
        return _stationOf[user];
    }

    /**
     * @dev Returns whole minutes credited to user.
     * @param user Address to look up.
     * @return Credited minutes.
     */
    function minutesOf(address user) external view returns (uint256) {
        return _minutesOf[user];
    }

    /**
     * @dev Returns the number of free stations.
     * @return Count of unoccupied stations.
     */
    function freeCount() external view returns (uint256) {
        uint256 count = 0;
        for (uint8 i = 1; i <= 6; i++) {
            if (_stations[i] == address(0)) {
                count++;
            }
        }
        return count;
    }
}
