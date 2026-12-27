// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MuonVetoTelemetry {
    struct Quadrant {
        uint256 quadrantId;
        uint256 muonRatePerSqmHr;
        uint256 resistivityKOhmCm;
        uint256 hitTotal;
        bool vetoArmed;
        uint256 timestamp;
    }

    address public steward;
    mapping(uint256 => Quadrant) public quadrants;
    uint256[] public quadrantIds;

    event QuadrantUpdated(uint256 indexed quadrantId, uint256 muonRatePerSqmHr, uint256 resistivityKOhmCm, uint256 hitTotal, bool vetoArmed, uint256 timestamp);
    event FluxSpike(uint256 indexed quadrantId, uint256 muonRatePerSqmHr, uint256 threshold);
    event StewardChanged(address indexed oldSteward, address indexed newSteward);

    error NotSteward();
    error InvalidQuadrant();

    modifier onlySteward() {
        if (msg.sender != steward) revert NotSteward();
        _;
    }

    constructor(address _steward) {
        steward = _steward;
    }

    function setSteward(address newSteward) external onlySteward {
        emit StewardChanged(steward, newSteward);
        steward = newSteward;
    }

    function updateQuadrant(
        uint256 quadrantId,
        uint256 muonRatePerSqmHr,
        uint256 resistivityKOhmCm,
        uint256 hitTotal,
        bool vetoArmed,
        uint256 spikeThreshold
    ) public onlySteward {
        if (quadrantId == 0) revert InvalidQuadrant();
        if (quadrants[quadrantId].timestamp == 0) {
            quadrantIds.push(quadrantId);
        }
        quadrants[quadrantId] = Quadrant({
            quadrantId: quadrantId,
            muonRatePerSqmHr: muonRatePerSqmHr,
            resistivityKOhmCm: resistivityKOhmCm,
            hitTotal: hitTotal,
            vetoArmed: vetoArmed,
            timestamp: block.timestamp
        });
        emit QuadrantUpdated(quadrantId, muonRatePerSqmHr, resistivityKOhmCm, hitTotal, vetoArmed, block.timestamp);
        if (muonRatePerSqmHr > spikeThreshold) {
            emit FluxSpike(quadrantId, muonRatePerSqmHr, spikeThreshold);
        }
    }

    function updateQuadrants(
        uint256[] calldata quadrantIds_,
        uint256[] calldata muonRates,
        uint256[] calldata resistivities,
        uint256[] calldata hitTotals,
        bool[] calldata vetoArmeds,
        uint256 spikeThreshold
    ) external onlySteward {
        uint256 n = quadrantIds_.length;
        require(muonRates.length == n && resistivities.length == n && hitTotals.length == n && vetoArmeds.length == n, "length mismatch");
        for (uint256 i = 0; i < n; i++) {
            updateQuadrant(quadrantIds_[i], muonRates[i], resistivities[i], hitTotals[i], vetoArmeds[i], spikeThreshold);
        }
    }

    function getQuadrant(uint256 quadrantId) external view returns (Quadrant memory) {
        return quadrants[quadrantId];
    }

    function quadrantCount() external view returns (uint256) {
        return quadrantIds.length;
    }
}
