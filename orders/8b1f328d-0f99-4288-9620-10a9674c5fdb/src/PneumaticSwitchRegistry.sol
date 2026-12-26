// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PneumaticSwitchRegistry
/// @notice Logs trunk-line blower pressure across brass junction vaults.
contract PneumaticSwitchRegistry {
    error InvalidDropLimit();
    error NotChiefEngineer();
    error InvalidVaultId();
    error InvalidPressure();

    struct VaultTelemetry {
        uint16 inletMbar;
        uint16 outletMbar;
        uint16 capsulesPerHr;
        uint64 timestamp;
    }

    address public chiefEngineer;
    uint16 public jamDropMbar;

    mapping(uint8 => VaultTelemetry) public latestVaultTelemetry;
    mapping(uint8 => uint256) public telemetryCount;

    event VaultLogged(uint8 indexed vaultId, uint16 inletMbar, uint16 outletMbar, bool jamSuspected);

    constructor(uint16 dropLimit) {
        if (dropLimit < 50 || dropLimit > 400) revert InvalidDropLimit();
        chiefEngineer = msg.sender;
        jamDropMbar = dropLimit;
    }

    modifier onlyChiefEngineer() {
        if (msg.sender != chiefEngineer) revert NotChiefEngineer();
        _;
    }

    function logVaultPressure(uint8 vaultId, uint16 inletMbar, uint16 outletMbar, uint16 capsulesPerHr) external onlyChiefEngineer {
        if (vaultId < 1 || vaultId > 20) revert InvalidVaultId();
        if (inletMbar < outletMbar || inletMbar > 1200) revert InvalidPressure();
        bool jamSuspected = (inletMbar - outletMbar) > jamDropMbar;
        latestVaultTelemetry[vaultId] = VaultTelemetry({
            inletMbar: inletMbar,
            outletMbar: outletMbar,
            capsulesPerHr: capsulesPerHr,
            timestamp: uint64(block.timestamp)
        });
        telemetryCount[vaultId] += 1;
        emit VaultLogged(vaultId, inletMbar, outletMbar, jamSuspected);
    }

    function latestVault(uint8 vaultId) external view returns (VaultTelemetry memory) {
        return latestVaultTelemetry[vaultId];
    }

    function hasJamAlert(uint8 vaultId) external view returns (bool) {
        VaultTelemetry memory t = latestVaultTelemetry[vaultId];
        if (t.timestamp == 0) return false;
        return (t.inletMbar - t.outletMbar) > jamDropMbar;
    }

    function setJamDropLimit(uint16 nextMbar) external onlyChiefEngineer {
        if (nextMbar < 50 || nextMbar > 400) revert InvalidDropLimit();
        jamDropMbar = nextMbar;
    }
}
