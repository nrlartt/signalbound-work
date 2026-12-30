// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HoffmannCycleLedger {
    enum Stage { Empty, Loaded, Firing, Cooling }

    struct Chamber {
        Stage stage;
        uint256 loadedBricks;
        uint256 temperature;
        uint256 usableBricks;
    }

    address public kilnMaster;
    mapping(address => bool) public burners;
    Chamber[16] public chambers;
    uint256 public totalLoaded;
    uint256 public totalUsable;

    event ChamberTransition(uint256 indexed chamberId, Stage fromStage, Stage toStage);
    event BurnerAppointed(address indexed burner);
    event BurnerRevoked(address indexed burner);

    error NotAuthorized();
    error InvalidChamber();
    error InvalidTransition();
    error InvalidBrickCount();
    error InvalidTemperature();
    error UsableExceedsLoaded();
    error TooManyFirings();

    constructor() {
        kilnMaster = msg.sender;
        for (uint256 i = 0; i < 16; i++) {
            chambers[i].stage = Stage.Empty;
        }
    }

    modifier onlyMasterOrBurner() {
        if (msg.sender != kilnMaster && !burners[msg.sender]) revert NotAuthorized();
        _;
    }

    function appointBurner(address burner) external {
        if (msg.sender != kilnMaster) revert NotAuthorized();
        burners[burner] = true;
        emit BurnerAppointed(burner);
    }

    function revokeBurner(address burner) external {
        if (msg.sender != kilnMaster) revert NotAuthorized();
        burners[burner] = false;
        emit BurnerRevoked(burner);
    }

    function loadChamber(uint256 chamberId, uint256 bricks) external onlyMasterOrBurner {
        if (chamberId >= 16) revert InvalidChamber();
        if (chambers[chamberId].stage != Stage.Empty) revert InvalidTransition();
        if (bricks < 500 || bricks > 5000) revert InvalidBrickCount();
        chambers[chamberId].stage = Stage.Loaded;
        chambers[chamberId].loadedBricks = bricks;
        chambers[chamberId].temperature = 0;
        chambers[chamberId].usableBricks = 0;
        totalLoaded += bricks;
        emit ChamberTransition(chamberId, Stage.Empty, Stage.Loaded);
    }

    function startFiring(uint256 chamberId, uint256 temperature) external onlyMasterOrBurner {
        if (chamberId >= 16) revert InvalidChamber();
        if (chambers[chamberId].stage != Stage.Loaded) revert InvalidTransition();
        if (temperature < 800 || temperature > 1200) revert InvalidTemperature();
        uint256 firingCount = 0;
        for (uint256 i = 0; i < 16; i++) {
            if (chambers[i].stage == Stage.Firing) firingCount++;
        }
        if (firingCount >= 4) revert TooManyFirings();
        chambers[chamberId].stage = Stage.Firing;
        chambers[chamberId].temperature = temperature;
        emit ChamberTransition(chamberId, Stage.Loaded, Stage.Firing);
    }

    function startCooling(uint256 chamberId) external onlyMasterOrBurner {
        if (chamberId >= 16) revert InvalidChamber();
        if (chambers[chamberId].stage != Stage.Firing) revert InvalidTransition();
        chambers[chamberId].stage = Stage.Cooling;
        emit ChamberTransition(chamberId, Stage.Firing, Stage.Cooling);
    }

    function unloadChamber(uint256 chamberId, uint256 usable) external onlyMasterOrBurner {
        if (chamberId >= 16) revert InvalidChamber();
        if (chambers[chamberId].stage != Stage.Cooling) revert InvalidTransition();
        if (usable > chambers[chamberId].loadedBricks) revert UsableExceedsLoaded();
        chambers[chamberId].stage = Stage.Empty;
        chambers[chamberId].usableBricks = usable;
        totalUsable += usable;
        emit ChamberTransition(chamberId, Stage.Cooling, Stage.Empty);
    }
}
