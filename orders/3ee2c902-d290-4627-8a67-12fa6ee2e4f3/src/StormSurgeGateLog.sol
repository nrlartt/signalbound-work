// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title StormSurgeGateLog
/// @notice On-chain closure ledger for the Maeslantkering storm surge barrier.
contract StormSurgeGateLog {
    /// @notice Address of the barrier chief (deployer).
    address public barrierChief;

    /// @notice Record of a single barrier closure.
    struct Closure {
        uint8 sectorId;
        int16 waterLevelCmNap;
        uint16 windKnots;
        address recorder;
        uint64 closedAt;
    }

    /// @dev Stored closure records.
    Closure[] private closures;

    /// @notice Emitted when a closure is logged.
    /// @param idx Index of the closure in the ledger.
    /// @param sectorId Sector gate identifier (1 or 2).
    /// @param waterLevelCmNap Water level at closure in cm NAP.
    event ClosureLogged(uint256 indexed idx, uint8 indexed sectorId, int16 waterLevelCmNap);

    /// @notice Reverts when the sector id is not 1 or 2.
    error InvalidSectorId();

    /// @notice Reverts when the water level is outside -200..500 cm NAP.
    error InvalidWaterLevel();

    /// @notice Reverts when wind speed exceeds 120 knots.
    error InvalidWind();

    /// @notice Sets the deployer as the barrier chief.
    constructor() {
        barrierChief = msg.sender;
    }

    /// @notice Logs a barrier closure.
    /// @param sectorId Sector gate identifier (1 or 2).
    /// @param waterLevelCmNap Water level in cm NAP (-200 to 500).
    /// @param windKnots Wind speed in knots (0 to 120).
    function logClosure(uint8 sectorId, int16 waterLevelCmNap, uint16 windKnots) external {
        if (sectorId != 1 && sectorId != 2) {
            revert InvalidSectorId();
        }
        if (waterLevelCmNap < -200 || waterLevelCmNap > 500) {
            revert InvalidWaterLevel();
        }
        if (windKnots > 120) {
            revert InvalidWind();
        }

        uint256 idx = closures.length;
        closures.push(
            Closure({
                sectorId: sectorId,
                waterLevelCmNap: waterLevelCmNap,
                windKnots: windKnots,
                recorder: msg.sender,
                closedAt: uint64(block.timestamp)
            })
        );

        emit ClosureLogged(idx, sectorId, waterLevelCmNap);
    }

    /// @notice Returns the number of recorded closures.
    /// @return The total closure count.
    function closureCount() external view returns (uint256) {
        return closures.length;
    }

    /// @notice Returns a closure record by index.
    /// @param idx The closure index.
    /// @return The closure record.
    function getClosure(uint256 idx) external view returns (Closure memory) {
        return closures[idx];
    }
}
