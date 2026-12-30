// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SunshineRecordLedger {
    address public networkCoordinator;

    struct Reading {
        uint16 stationId;
        uint32 day;
        uint16 sunshineTenths;
        uint8 cloudOktas;
        bool flagged;
    }

    mapping(address => bool) public isObserver;
    mapping(uint16 => mapping(uint32 => bool)) public hasReading;
    mapping(uint16 => uint32) public lastDay;
    mapping(uint16 => Reading[]) private readingsByStation;
    mapping(uint16 => uint256) public totalSunshineTenths;

    event ObserverAdded(address indexed observer);
    event ObserverRemoved(address indexed observer);
    event ReadingSubmitted(address indexed observer, uint16 indexed stationId, uint32 day, uint16 sunshineTenths, uint8 cloudOktas);
    event ReadingFlagged(uint16 indexed stationId, uint32 day, bool flagged);

    error NotCoordinator();
    error NotObserver();
    error InvalidStation();
    error InvalidSunshine();
    error InvalidCloud();
    error DuplicateDay();
    error DayNotIncreasing();
    error ReadingNotFound();

    modifier onlyCoordinator() {
        if (msg.sender != networkCoordinator) revert NotCoordinator();
        _;
    }

    modifier onlyObserver() {
        if (!isObserver[msg.sender]) revert NotObserver();
        _;
    }

    constructor() {
        networkCoordinator = msg.sender;
    }

    function addObserver(address observer) external onlyCoordinator {
        isObserver[observer] = true;
        emit ObserverAdded(observer);
    }

    function removeObserver(address observer) external onlyCoordinator {
        isObserver[observer] = false;
        emit ObserverRemoved(observer);
    }

    function submitReading(uint16 stationId, uint32 day, uint16 sunshineTenths, uint8 cloudOktas) external onlyObserver {
        if (stationId == 0) revert InvalidStation();
        if (sunshineTenths > 240) revert InvalidSunshine();
        if (cloudOktas > 8) revert InvalidCloud();
        if (hasReading[stationId][day]) revert DuplicateDay();
        if (readingsByStation[stationId].length > 0 && day <= lastDay[stationId]) revert DayNotIncreasing();

        Reading memory r = Reading(stationId, day, sunshineTenths, cloudOktas, false);
        readingsByStation[stationId].push(r);
        hasReading[stationId][day] = true;
        lastDay[stationId] = day;
        totalSunshineTenths[stationId] += sunshineTenths;

        emit ReadingSubmitted(msg.sender, stationId, day, sunshineTenths, cloudOktas);
    }

    function flagReading(uint16 stationId, uint32 day, bool flagged) external onlyCoordinator {
        uint256 idx = _findIndex(stationId, day);
        Reading storage r = readingsByStation[stationId][idx];
        if (r.flagged == flagged) return;
        r.flagged = flagged;
        if (flagged) {
            totalSunshineTenths[stationId] -= r.sunshineTenths;
        } else {
            totalSunshineTenths[stationId] += r.sunshineTenths;
        }
        emit ReadingFlagged(stationId, day, flagged);
    }

    function _findIndex(uint16 stationId, uint32 day) internal view returns (uint256) {
        Reading[] storage arr = readingsByStation[stationId];
        for (uint256 i = 0; i < arr.length; i++) {
            if (arr[i].day == day) return i;
        }
        revert ReadingNotFound();
    }

    function readingCount(uint16 stationId) external view returns (uint256) {
        return readingsByStation[stationId].length;
    }

    function getReading(uint16 stationId, uint256 index) external view returns (Reading memory) {
        return readingsByStation[stationId][index];
    }

    function latestReading(uint16 stationId) external view returns (Reading memory) {
        Reading[] storage arr = readingsByStation[stationId];
        if (arr.length == 0) revert ReadingNotFound();
        return arr[arr.length - 1];
    }

    function totalSunshine(uint16 stationId) external view returns (uint256) {
        return totalSunshineTenths[stationId];
    }
}
