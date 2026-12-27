// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SluiceTideController
/// @notice Coordinates tidal intake gates for the Ston-Mali Peljesac Adriatic Salt-Pan Saltern Network.
/// @dev Enforces high-tide salinity minimums (tenths of Baume degrees) and auto-locks gates during storm-surge rain alerts.
contract SluiceTideController {
    /// @notice The three tidal intake gates.
    enum Gate {
        NorthChannel,
        MainLagoon,
        SouthWeir
    }

    /// @notice Address authorized to manage salinity minimums and storm-surge alerts.
    address public owner;

    /// @notice Minimum required salinity in tenths of Baume degrees for gate cycling.
    uint256 public salinityMinimumTenths;

    /// @notice Whether a storm-surge rain alert is active; when active, gates are locked.
    bool public stormSurgeActive;

    /// @notice Current open/closed state of each gate.
    mapping(Gate => bool) public gateOpen;

    /// @notice Timestamp of the last cycle for each gate.
    mapping(Gate => uint256) public lastCycleTime;

    /// @notice Emitted when the salinity minimum is updated.
    /// @param tenths The new minimum salinity in tenths of Baume degrees.
    event SalinityMinimumSet(uint256 tenths);

    /// @notice Emitted when the storm-surge rain alert state changes.
    /// @param active True when storm-surge alert is active, false when cleared.
    event StormSurgeAlert(bool active);

    /// @notice Emitted on every verifiable gate-cycle action.
    /// @param gate The gate that was cycled.
    /// @param open The resulting open state of the gate.
    /// @param timestamp The block timestamp of the cycle.
    event GateCycled(Gate indexed gate, bool open, uint256 timestamp);

    /// @notice Thrown when a caller is not the owner.
    error NotOwner();

    /// @notice Thrown when a gate cycle is attempted during an active storm-surge alert.
    error StormSurgeLocked();

    /// @notice Thrown when measured salinity is below the configured minimum.
    /// @param actual The measured salinity in tenths of Baume degrees.
    /// @param minimum The required minimum salinity in tenths of Baume degrees.
    error SalinityTooLow(uint256 actual, uint256 minimum);

    /// @notice Initializes the controller with an initial salinity minimum.
    /// @param initialSalinityMinimumTenths The initial minimum salinity in tenths of Baume degrees.
    constructor(uint256 initialSalinityMinimumTenths) {
        owner = msg.sender;
        salinityMinimumTenths = initialSalinityMinimumTenths;
        emit SalinityMinimumSet(initialSalinityMinimumTenths);
    }

    /// @notice Restricts a function to the owner.
    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /// @notice Sets the minimum high-tide salinity required for gate cycling.
    /// @param tenths The new minimum salinity in tenths of Baume degrees.
    function setSalinityMinimum(uint256 tenths) external onlyOwner {
        salinityMinimumTenths = tenths;
        emit SalinityMinimumSet(tenths);
    }

    /// @notice Sets or clears the storm-surge rain alert; when activated, all gates are automatically locked closed.
    /// @param active True to activate the storm-surge alert, false to clear it.
    function setStormSurge(bool active) external onlyOwner {
        stormSurgeActive = active;
        if (active) {
            _lockGate(Gate.NorthChannel);
            _lockGate(Gate.MainLagoon);
            _lockGate(Gate.SouthWeir);
        }
        emit StormSurgeAlert(active);
    }

    /// @notice Cycles a tidal intake gate to the requested state when conditions allow.
    /// @param gate The gate to cycle (NorthChannel, MainLagoon, or SouthWeir).
    /// @param open The desired open state for the gate.
    /// @param measuredSalinityTenths The measured high-tide salinity in tenths of Baume degrees.
    function cycleGate(Gate gate, bool open, uint256 measuredSalinityTenths) external {
        if (stormSurgeActive) revert StormSurgeLocked();
        if (measuredSalinityTenths < salinityMinimumTenths) {
            revert SalinityTooLow(measuredSalinityTenths, salinityMinimumTenths);
        }
        gateOpen[gate] = open;
        lastCycleTime[gate] = block.timestamp;
        emit GateCycled(gate, open, block.timestamp);
    }

    /// @notice Returns the current status of a gate.
    /// @param gate The gate to query.
    /// @return isOpen Whether the gate is open.
    /// @return lastCycle The timestamp of the last cycle for the gate.
    function getGateStatus(Gate gate) external view returns (bool isOpen, uint256 lastCycle) {
        return (gateOpen[gate], lastCycleTime[gate]);
    }

    /// @dev Locks a gate closed and emits a verifiable gate-cycle event.
    /// @param gate The gate to lock closed.
    function _lockGate(Gate gate) internal {
        gateOpen[gate] = false;
        lastCycleTime[gate] = block.timestamp;
        emit GateCycled(gate, false, block.timestamp);
    }
}
