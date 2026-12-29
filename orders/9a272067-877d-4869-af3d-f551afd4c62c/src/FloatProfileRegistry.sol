// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract FloatProfileRegistry {
    address public floatCoordinator;

    struct Profile {
        uint32 floatId;
        uint16 cycle;
        uint16 pressure;
        int16 temperature;
        uint16 salinity;
        address submitter;
    }

    Profile[] public profiles;
    mapping(uint32 => uint256) public profileCountByFloat;
    mapping(uint32 => uint16) public lastCycleByFloat;
    mapping(uint32 => uint256) public latestIndexByFloat;
    mapping(address => bool) public operators;

    event OperatorAuthorized(address indexed operator);
    event OperatorRevoked(address indexed operator);
    event ProfileSubmitted(
        uint256 indexed globalIndex,
        uint32 indexed floatId,
        uint16 cycle,
        uint16 pressure,
        int16 temperature,
        uint16 salinity,
        address indexed submitter
    );

    error NotCoordinator();
    error NotOperator();
    error ZeroFloatId();
    error PressureTooHigh();
    error TemperatureOutOfRange();
    error SalinityOutOfRange();
    error CycleNotIncreasing();

    constructor() {
        floatCoordinator = msg.sender;
    }

    modifier onlyCoordinator() {
        if (msg.sender != floatCoordinator) revert NotCoordinator();
        _;
    }

    modifier onlyOperator() {
        if (!operators[msg.sender]) revert NotOperator();
        _;
    }

    function authorizeOperator(address operator) external onlyCoordinator {
        operators[operator] = true;
        emit OperatorAuthorized(operator);
    }

    function revokeOperator(address operator) external onlyCoordinator {
        operators[operator] = false;
        emit OperatorRevoked(operator);
    }

    function submitProfile(
        uint32 floatId,
        uint16 cycle,
        uint16 pressure,
        int16 temperature,
        uint16 salinity
    ) external onlyOperator {
        if (floatId == 0) revert ZeroFloatId();
        if (pressure > 6000) revert PressureTooHigh();
        if (temperature < -250 || temperature > 4000) revert TemperatureOutOfRange();
        if (salinity > 4200) revert SalinityOutOfRange();
        if (profileCountByFloat[floatId] > 0 && cycle <= lastCycleByFloat[floatId]) revert CycleNotIncreasing();

        uint256 globalIndex = profiles.length;
        profiles.push(Profile({
            floatId: floatId,
            cycle: cycle,
            pressure: pressure,
            temperature: temperature,
            salinity: salinity,
            submitter: msg.sender
        }));
        profileCountByFloat[floatId] += 1;
        lastCycleByFloat[floatId] = cycle;
        latestIndexByFloat[floatId] = globalIndex;

        emit ProfileSubmitted(globalIndex, floatId, cycle, pressure, temperature, salinity, msg.sender);
    }

    function profileCount() external view returns (uint256) {
        return profiles.length;
    }

    function getProfile(uint256 index) external view returns (Profile memory) {
        return profiles[index];
    }

    function latestProfile(uint32 floatId) external view returns (Profile memory) {
        return profiles[latestIndexByFloat[floatId]];
    }
}
