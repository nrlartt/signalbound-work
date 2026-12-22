pragma solidity 0.8.24;

contract ExtractorSlot {
    address public immutable yardWarden;

    error NotYardWarden();
    error BadUnit();
    error BadCapacity();
    error UnitExists();
    error NoSuchUnit();
    error UnitBusy();
    error TooManyFrames();
    error NotKeeperOrWarden();
    error UnitFree();

    struct Unit {
        bool exists;
        uint16 maxFrames;
        address keeper;
        uint16 frameCount;
    }

    mapping(uint8 => Unit) public units;
    uint256 private totalRegistered;

    event ExtractorRegistered(uint8 indexed unitId, uint16 maxFrames);
    event ExtractorBooked(uint8 indexed unitId, address indexed keeper, uint16 frameCount);
    event ExtractorReleased(uint8 indexed unitId, address indexed keeper);

    constructor() {
        yardWarden = msg.sender;
    }

    function registerExtractor(uint8 unitId, uint16 maxFrames) external {
        if (msg.sender != yardWarden) {
            revert NotYardWarden();
        }
        if (unitId < 1 || unitId > 16) {
            revert BadUnit();
        }
        if (maxFrames < 4 || maxFrames > 40) {
            revert BadCapacity();
        }
        if (units[unitId].exists) {
            revert UnitExists();
        }

        units[unitId] = Unit({
            exists: true,
            maxFrames: maxFrames,
            keeper: address(0),
            frameCount: 0
        });
        totalRegistered += 1;

        emit ExtractorRegistered(unitId, maxFrames);
    }

    function bookExtractor(uint8 unitId, uint16 frameCount) external {
        Unit storage unit = units[unitId];
        if (!unit.exists) {
            revert NoSuchUnit();
        }
        if (unit.keeper != address(0)) {
            revert UnitBusy();
        }
        if (frameCount == 0 || frameCount > unit.maxFrames) {
            revert TooManyFrames();
        }

        unit.keeper = msg.sender;
        unit.frameCount = frameCount;

        emit ExtractorBooked(unitId, msg.sender, frameCount);
    }

    function releaseExtractor(uint8 unitId) external {
        Unit storage unit = units[unitId];
        if (!unit.exists) {
            revert NoSuchUnit();
        }
        if (unit.keeper == address(0)) {
            revert UnitFree();
        }
        if (msg.sender != unit.keeper && msg.sender != yardWarden) {
            revert NotKeeperOrWarden();
        }

        address previousKeeper = unit.keeper;
        unit.keeper = address(0);
        unit.frameCount = 0;

        emit ExtractorReleased(unitId, previousKeeper);
    }

    function unitOf(uint8 unitId) external view returns (bool exists, uint16 maxFrames, address keeper, uint16 frameCount) {
        Unit storage unit = units[unitId];
        return (unit.exists, unit.maxFrames, unit.keeper, unit.frameCount);
    }

    function freeUnitCount() external view returns (uint256 count) {
        count = 0;
        for (uint8 i = 1; i <= 16; i++) {
            Unit storage unit = units[i];
            if (unit.exists && unit.keeper == address(0)) {
                count += 1;
            }
        }
    }

    function totalUnits() external view returns (uint256 count) {
        return totalRegistered;
    }
}