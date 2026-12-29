// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BadgirReadings {
    address public immutable towerArchivist;

    struct Reading {
        int16 indoorTenths;
        int16 outdoorTenths;
        uint16 windTenths;
        int16 coolingDiffTenths;
    }

    struct Tower {
        uint256 id;
        string neighbourhood;
        bool retired;
        Reading[] readings;
    }

    Tower[] private towers;
    mapping(address => bool) public isMonitor;

    event TowerRegistered(uint256 indexed towerId, string neighbourhood);
    event TowerRetired(uint256 indexed towerId);
    event MonitorChanged(address indexed monitor, bool allowed);
    event ReadingStored(
        uint256 indexed towerId,
        int16 indoorTenths,
        int16 outdoorTenths,
        uint16 windTenths,
        int16 coolingDiffTenths
    );

    error NotArchivist();
    error NotAuthorized();
    error TowerNotFound();
    error TowerRetiredError();
    error InvalidNeighbourhoodLength();
    error InvalidTemperature();
    error InvalidWindSpeed();

    constructor() {
        towerArchivist = msg.sender;
    }

    modifier onlyArchivist() {
        if (msg.sender != towerArchivist) revert NotArchivist();
        _;
    }

    function registerTower(string calldata neighbourhood) external onlyArchivist returns (uint256 towerId) {
        bytes memory name = bytes(neighbourhood);
        if (name.length == 0 || name.length > 48) revert InvalidNeighbourhoodLength();
        towerId = towers.length + 1;
        Tower storage tower = towers.push();
        tower.id = towerId;
        tower.neighbourhood = neighbourhood;
        emit TowerRegistered(towerId, neighbourhood);
    }

    function setMonitor(address monitor, bool allowed) external onlyArchivist {
        isMonitor[monitor] = allowed;
        emit MonitorChanged(monitor, allowed);
    }

    function retireTower(uint256 towerId) external onlyArchivist {
        Tower storage tower = _tower(towerId);
        tower.retired = true;
        emit TowerRetired(towerId);
    }

    function addReading(
        uint256 towerId,
        int16 indoorTenths,
        int16 outdoorTenths,
        uint16 windTenths
    ) external {
        if (msg.sender != towerArchivist && !isMonitor[msg.sender]) revert NotAuthorized();
        Tower storage tower = _tower(towerId);
        if (tower.retired) revert TowerRetiredError();
        if (indoorTenths < -200 || indoorTenths > 600) revert InvalidTemperature();
        if (outdoorTenths < -200 || outdoorTenths > 600) revert InvalidTemperature();
        if (windTenths > 500) revert InvalidWindSpeed();
        int16 coolingDiff = outdoorTenths - indoorTenths;
        tower.readings.push(Reading({
            indoorTenths: indoorTenths,
            outdoorTenths: outdoorTenths,
            windTenths: windTenths,
            coolingDiffTenths: coolingDiff
        }));
        emit ReadingStored(towerId, indoorTenths, outdoorTenths, windTenths, coolingDiff);
    }

    function towerCount() external view returns (uint256) {
        return towers.length;
    }

    function getTower(uint256 towerId) external view returns (uint256 id, string memory neighbourhood, bool retired) {
        Tower storage tower = _tower(towerId);
        return (tower.id, tower.neighbourhood, tower.retired);
    }

    function readingCount(uint256 towerId) external view returns (uint256) {
        return _tower(towerId).readings.length;
    }

    function getReading(uint256 towerId, uint256 index)
        external
        view
        returns (int16 indoorTenths, int16 outdoorTenths, uint16 windTenths, int16 coolingDiffTenths)
    {
        Tower storage tower = _tower(towerId);
        if (index >= tower.readings.length) revert TowerNotFound();
        Reading storage reading = tower.readings[index];
        return (reading.indoorTenths, reading.outdoorTenths, reading.windTenths, reading.coolingDiffTenths);
    }

    function _tower(uint256 towerId) internal view returns (Tower storage) {
        if (towerId == 0 || towerId > towers.length) revert TowerNotFound();
        return towers[towerId - 1];
    }
}
