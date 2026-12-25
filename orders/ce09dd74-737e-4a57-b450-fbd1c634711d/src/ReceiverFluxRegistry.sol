// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ReceiverFluxRegistry
/// @notice Records receiver-panel thermal flux readings for the Ouarzazate Heliostat Solar Tower.
/// @dev Supervisor-gated registry supporting up to 16 vertical absorber panels.
contract ReceiverFluxRegistry {
    /// @notice Address authorized to submit readings and update limits.
    address public supervisor;

    /// @notice Peak flux limit in kW/m2 above which defocus is required.
    uint16 public peakFluxLimitKwM2;

    /// @notice A single panel reading snapshot.
    struct PanelReading {
        uint16 fluxKwM2;
        uint16 tubeTempC;
        uint16 windKmh;
        uint64 timestamp;
    }

    /// @notice Latest reading per panel id.
    mapping(uint8 => PanelReading) public latestReading;

    /// @notice Total number of readings submitted per panel id.
    mapping(uint8 => uint256) public readingTotal;

    /// @notice Reverts when the flux limit is outside the allowed range.
    error InvalidFluxLimit();

    /// @notice Reverts when the caller is not the supervisor.
    error Unauthorized();

    /// @notice Reverts when the panel id is outside 1..16.
    error InvalidPanelId();

    /// @notice Reverts when the submitted flux exceeds the maximum accepted value.
    error FluxTooHigh();

    /// @notice Emitted when a panel flux reading is recorded.
    /// @param panelId The panel identifier (1..16).
    /// @param fluxKwM2 The measured flux in kW/m2.
    /// @param tubeTempC The measured tube temperature in degrees C.
    /// @param defocusAlert True when flux exceeds the configured peak limit.
    event PanelFluxLogged(uint8 indexed panelId, uint16 fluxKwM2, uint16 tubeTempC, bool defocusAlert);

    /// @notice Initializes the registry with a supervisor and peak flux limit.
    /// @param _peakFluxLimitKwM2 The initial peak flux limit in kW/m2 (600..1200).
    constructor(uint16 _peakFluxLimitKwM2) {
        if (_peakFluxLimitKwM2 < 600 || _peakFluxLimitKwM2 > 1200) revert InvalidFluxLimit();
        supervisor = msg.sender;
        peakFluxLimitKwM2 = _peakFluxLimitKwM2;
    }

    /// @dev Restricts a function to the supervisor.
    modifier onlySupervisor() {
        if (msg.sender != supervisor) revert Unauthorized();
        _;
    }

    /// @notice Submits a thermal flux reading for a receiver panel.
    /// @param panelId The panel identifier (1..16).
    /// @param fluxKwM2 The measured flux in kW/m2 (must be <= 2000).
    /// @param tubeTempC The measured tube temperature in degrees C.
    /// @param windKmh The measured wind speed in km/h.
    function submitPanelFlux(uint8 panelId, uint16 fluxKwM2, uint16 tubeTempC, uint16 windKmh) external onlySupervisor {
        if (panelId < 1 || panelId > 16) revert InvalidPanelId();
        if (fluxKwM2 > 2000) revert FluxTooHigh();

        bool defocusAlert = fluxKwM2 > peakFluxLimitKwM2;
        latestReading[panelId] = PanelReading({
            fluxKwM2: fluxKwM2,
            tubeTempC: tubeTempC,
            windKmh: windKmh,
            timestamp: uint64(block.timestamp)
        });
        readingTotal[panelId] += 1;

        emit PanelFluxLogged(panelId, fluxKwM2, tubeTempC, defocusAlert);
    }

    /// @notice Returns the latest reading for a panel.
    /// @param panelId The panel identifier.
    /// @return The latest PanelReading for the given panel.
    function getPanelReading(uint8 panelId) external view returns (PanelReading memory) {
        return latestReading[panelId];
    }

    /// @notice Indicates whether a panel currently requires defocus.
    /// @param panelId The panel identifier.
    /// @return True if the latest recorded flux exceeds the peak flux limit.
    function requiresDefocus(uint8 panelId) external view returns (bool) {
        return latestReading[panelId].fluxKwM2 > peakFluxLimitKwM2;
    }

    /// @notice Updates the peak flux limit.
    /// @param nextLimitKwM2 The new peak flux limit in kW/m2 (600..1200).
    function setFluxLimit(uint16 nextLimitKwM2) external onlySupervisor {
        if (nextLimitKwM2 < 600 || nextLimitKwM2 > 1200) revert InvalidFluxLimit();
        peakFluxLimitKwM2 = nextLimitKwM2;
    }
}
