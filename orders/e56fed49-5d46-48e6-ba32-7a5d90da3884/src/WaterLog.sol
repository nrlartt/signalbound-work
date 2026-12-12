// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title WaterLog
/// @notice Records aquarium water checks and tracks which tanks are quarantined.
contract WaterLog {
    error NotCurator();
    error NotAquarist();
    error BadTank();
    error StillUnhealthy();

    event Recorded(uint8 indexed tank, bool healthy, uint8 streak);
    event Quarantined(uint8 indexed tank);
    event Released(uint8 indexed tank);

    struct TankState {
        uint16 centiPh;
        uint16 centiAmmonia;
        uint16 deciTemp;
        uint64 at;
        bool healthy;
        uint16 streak;
        bool inQuarantine;
    }

    uint8 private constant MAX_TANK = 40;
    uint8 private constant QUARANTINE_STREAK = 3;

    /// @notice The deployer, who manages aquarists and releases quarantined tanks.
    address public immutable curator;

    /// @notice Whether an address may record water checks.
    mapping(address => bool) public aquarists;

    mapping(uint8 => TankState) private tanks;

    modifier onlyCurator() {
        if (msg.sender != curator) revert NotCurator();
        _;
    }

    /// @notice Assigns the curator role to the deployer.
    constructor() {
        curator = msg.sender;
    }

    /// @notice Allows an address to record water checks. Only the curator may grant access.
    /// @param account The address to authorize.
    function addAquarist(address account) external onlyCurator {
        aquarists[account] = true;
    }

    /// @notice Revokes an address's recording access. Only the curator may revoke access.
    /// @param account The address to remove.
    function removeAquarist(address account) external onlyCurator {
        delete aquarists[account];
    }

    /// @notice Stores a tank's latest water check and updates its unhealthy streak.
    /// @dev Only aquarists may record. Three consecutive unhealthy checks trigger quarantine.
    /// The full count is stored as uint16 and exposed by streakOf. The Recorded event
    /// carries a uint8 streak field; values above 255 are encoded as 255 (saturation).
    /// @param tank The tank number, from 1 through 40.
    /// @param centiPh The pH in hundredths.
    /// @param centiAmmonia The ammonia reading in hundredths.
    /// @param deciTemp The temperature in tenths.
    function record(uint8 tank, uint16 centiPh, uint16 centiAmmonia, uint16 deciTemp) external {
        if (!aquarists[msg.sender]) revert NotAquarist();
        _validateTank(tank);

        TankState storage state = tanks[tank];
        bool healthy = centiPh >= 780 && centiPh <= 850 && centiAmmonia <= 25 && deciTemp >= 220
            && deciTemp <= 280;

        state.centiPh = centiPh;
        state.centiAmmonia = centiAmmonia;
        state.deciTemp = deciTemp;
        state.at = uint64(block.timestamp);
        state.healthy = healthy;

        if (healthy) {
            state.streak = 0;
        } else {
            state.streak += 1;
        }

        uint8 eventStreak = state.streak > type(uint8).max ? type(uint8).max : uint8(state.streak);
        emit Recorded(tank, healthy, eventStreak);
        if (!state.inQuarantine && state.streak >= QUARANTINE_STREAK) {
            state.inQuarantine = true;
            emit Quarantined(tank);
        }
    }

    /// @notice Removes a tank from quarantine if its latest reading is healthy.
    /// @dev Only the curator may release. A healthy tank outside quarantine returns without an event.
    /// @param tank The tank number, from 1 through 40.
    function release(uint8 tank) external onlyCurator {
        _validateTank(tank);
        TankState storage state = tanks[tank];
        if (!state.healthy) revert StillUnhealthy();
        if (!state.inQuarantine) return;

        state.inQuarantine = false;
        emit Released(tank);
    }

    /// @notice Returns the latest water check. An unread tank returns zeros and false.
    /// @param tank The tank number, from 1 through 40.
    /// @return centiPh The pH in hundredths.
    /// @return centiAmmonia The ammonia reading in hundredths.
    /// @return deciTemp The temperature in tenths.
    /// @return at The block timestamp when the check was recorded.
    /// @return healthy Whether all health thresholds were met.
    function lastReading(uint8 tank)
        external
        view
        returns (uint16 centiPh, uint16 centiAmmonia, uint16 deciTemp, uint64 at, bool healthy)
    {
        _validateTank(tank);
        TankState storage state = tanks[tank];
        return (state.centiPh, state.centiAmmonia, state.deciTemp, state.at, state.healthy);
    }

    /// @notice Returns the consecutive unhealthy reading count.
    /// @dev Stored as uint16 so counts above 255 are tracked exactly.
    /// @param tank The tank number, from 1 through 40.
    /// @return The unhealthy streak since the most recent healthy reading.
    function streakOf(uint8 tank) external view returns (uint16) {
        _validateTank(tank);
        return tanks[tank].streak;
    }

    /// @notice Returns whether a tank is currently in quarantine.
    /// @param tank The tank number, from 1 through 40.
    /// @return Whether the tank is in quarantine.
    function quarantined(uint8 tank) external view returns (bool) {
        _validateTank(tank);
        return tanks[tank].inQuarantine;
    }

    /// @notice Lists every quarantined tank in ascending order.
    /// @return The tank numbers currently in quarantine.
    function quarantinedTanks() external view returns (uint8[] memory) {
        uint8[MAX_TANK] memory matches;
        uint256 count;
        for (uint8 tank = 1; tank <= MAX_TANK; ++tank) {
            if (tanks[tank].inQuarantine) {
                matches[count] = tank;
                ++count;
            }
        }

        uint8[] memory result = new uint8[](count);
        for (uint256 i; i < count; ++i) {
            result[i] = matches[i];
        }
        return result;
    }

    function _validateTank(uint8 tank) private pure {
        if (tank == 0 || tank > MAX_TANK) revert BadTank();
    }
}