// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CamanchacaMeshVoucher
/// @notice Composable fog-net allotment and water-share binder for the Alto Patache Camanchaca Fog-Harvesting Network.
contract CamanchacaMeshVoucher {
    struct Plot {
        uint256 plotId;
        string ridgeZone;
        uint256 meshAreaSqm;
        address owner;
        address steward;
        bool hasSteward;
    }

    struct YieldCertificate {
        uint256 plotId;
        uint256 season;
        uint256 yieldLiters;
        bool bound;
    }

    struct HarvestBatch {
        uint256 plotId;
        uint256 liters;
        uint256 timestamp;
        address verifier;
    }

    error PlotNotFound(uint256 plotId);
    error NotPlotOwner(uint256 plotId, address caller);
    error StewardAlreadySet(uint256 plotId);
    error NoSteward(uint256 plotId);
    error YieldAlreadyBound(uint256 plotId, uint256 season);
    error InsufficientYield(uint256 plotId, uint256 requested, uint256 available);
    error ZeroAmount();
    error ZeroArea();
    error EmptyZone();
    error NotVerifier(address caller);

    event PlotMinted(uint256 indexed plotId, address indexed owner, string ridgeZone, uint256 meshAreaSqm);
    event StewardAppointed(uint256 indexed plotId, address indexed steward);
    event StewardRevoked(uint256 indexed plotId, address indexed previousSteward);
    event YieldBound(uint256 indexed plotId, uint256 indexed season, uint256 yieldLiters);
    event HarvestRecorded(uint256 indexed plotId, uint256 liters, address indexed verifier);
    event Drawdown(uint256 indexed plotId, address indexed recipient, uint256 amount);

    address public immutable verifier;
    uint256 public plotCount;
    mapping(uint256 => Plot) public plots;
    mapping(uint256 => mapping(uint256 => YieldCertificate)) public yields;
    mapping(uint256 => uint256) public cisternBalance;
    mapping(uint256 => uint256) public totalHarvested;
    HarvestBatch[] public harvests;

    constructor(address _verifier) {
        verifier = _verifier;
    }

    function mintPlot(string calldata ridgeZone, uint256 meshAreaSqm) external returns (uint256 plotId) {
        if (bytes(ridgeZone).length == 0) revert EmptyZone();
        if (meshAreaSqm == 0) revert ZeroArea();
        plotCount++;
        plotId = plotCount;
        plots[plotId] = Plot({
            plotId: plotId,
            ridgeZone: ridgeZone,
            meshAreaSqm: meshAreaSqm,
            owner: msg.sender,
            steward: address(0),
            hasSteward: false
        });
        emit PlotMinted(plotId, msg.sender, ridgeZone, meshAreaSqm);
    }

    function appointSteward(uint256 plotId, address steward) external {
        Plot storage p = plots[plotId];
        if (p.plotId == 0) revert PlotNotFound(plotId);
        if (p.owner != msg.sender) revert NotPlotOwner(plotId, msg.sender);
        if (p.hasSteward) revert StewardAlreadySet(plotId);
        p.steward = steward;
        p.hasSteward = true;
        emit StewardAppointed(plotId, steward);
    }

    function revokeSteward(uint256 plotId) external {
        Plot storage p = plots[plotId];
        if (p.plotId == 0) revert PlotNotFound(plotId);
        if (p.owner != msg.sender) revert NotPlotOwner(plotId, msg.sender);
        if (!p.hasSteward) revert NoSteward(plotId);
        address prev = p.steward;
        p.steward = address(0);
        p.hasSteward = false;
        emit StewardRevoked(plotId, prev);
    }

    function bindYield(uint256 plotId, uint256 season, uint256 yieldLiters) external {
        Plot storage p = plots[plotId];
        if (p.plotId == 0) revert PlotNotFound(plotId);
        if (p.owner != msg.sender) revert NotPlotOwner(plotId, msg.sender);
        if (yields[plotId][season].bound) revert YieldAlreadyBound(plotId, season);
        yields[plotId][season] = YieldCertificate({
            plotId: plotId,
            season: season,
            yieldLiters: yieldLiters,
            bound: true
        });
        cisternBalance[plotId] += yieldLiters;
        emit YieldBound(plotId, season, yieldLiters);
    }

    function recordHarvest(uint256 plotId, uint256 liters) external {
        if (msg.sender != verifier) revert NotVerifier(msg.sender);
        Plot storage p = plots[plotId];
        if (p.plotId == 0) revert PlotNotFound(plotId);
        if (liters == 0) revert ZeroAmount();
        harvests.push(HarvestBatch({
            plotId: plotId,
            liters: liters,
            timestamp: block.timestamp,
            verifier: msg.sender
        }));
        totalHarvested[plotId] += liters;
        emit HarvestRecorded(plotId, liters, msg.sender);
    }

    function drawdown(uint256 plotId, uint256 amount, address recipient) external {
        Plot storage p = plots[plotId];
        if (p.plotId == 0) revert PlotNotFound(plotId);
        if (p.owner != msg.sender && !(p.hasSteward && p.steward == msg.sender)) {
            revert NotPlotOwner(plotId, msg.sender);
        }
        if (amount == 0) revert ZeroAmount();
        if (amount > cisternBalance[plotId]) {
            revert InsufficientYield(plotId, amount, cisternBalance[plotId]);
        }
        // proportional drawdown: reduce cistern balance by exactly the requested amount
        cisternBalance[plotId] -= amount;
        emit Drawdown(plotId, recipient, amount);
    }

    function getPlot(uint256 plotId) external view returns (Plot memory) {
        return plots[plotId];
    }

    function harvestCount() external view returns (uint256) {
        return harvests.length;
    }
}
