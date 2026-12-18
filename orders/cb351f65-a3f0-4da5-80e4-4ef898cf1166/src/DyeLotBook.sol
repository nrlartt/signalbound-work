// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title DyeLotBook
/// @notice Willowloom Textile Guild's permanent log of natural dye baths brewed in the studio.
/// @dev The deployer is the masterDyer. Nothing is payable and there are no constructor arguments.
contract DyeLotBook {
    /// @notice Caller is not the master dyer.
    error NotMasterDyer();
    /// @notice Plant name must be 2-32 bytes.
    error BadPlant();
    /// @notice Mordant name must be 2-24 bytes.
    error BadMordant();
    /// @notice Cloth weight must be 50-50000 grams.
    error BadWeight();
    /// @notice The requested lot does not exist.
    error NoSuchLot();

    /// @notice Emitted when a dye lot is recorded.
    event LotRecorded(uint256 indexed id, string plant, uint16 clothGrams);
    /// @notice Emitted when a lot's lightfast flag is set.
    event LightfastMarked(uint256 indexed id, bool passed);

    struct Lot {
        string plant;
        string mordant;
        uint16 clothGrams;
        uint64 brewedAt;
        bool lightfast;
    }

    /// @notice The only address allowed to record and flag lots.
    address public immutable masterDyer;

    mapping(uint256 => Lot) private _lots;
    uint256 private _lotCount;
    uint256 private _lightfastCount;

    modifier onlyMasterDyer() {
        if (msg.sender != masterDyer) revert NotMasterDyer();
        _;
    }

    constructor() {
        masterDyer = msg.sender;
    }

    /// @notice Record a new dye lot; ids start at 1.
    /// @param plant Dye plant name, 2-32 bytes.
    /// @param mordant Mordant name, 2-24 bytes.
    /// @param clothGrams Cloth weight in grams, 50-50000.
    function recordLot(string calldata plant, string calldata mordant, uint16 clothGrams)
        external
        onlyMasterDyer
    {
        uint256 plantLen = bytes(plant).length;
        if (plantLen < 2 || plantLen > 32) revert BadPlant();
        uint256 mordantLen = bytes(mordant).length;
        if (mordantLen < 2 || mordantLen > 24) revert BadMordant();
        if (clothGrams < 50 || clothGrams > 50000) revert BadWeight();

        uint256 id = ++_lotCount;
        _lots[id] = Lot({
            plant: plant,
            mordant: mordant,
            clothGrams: clothGrams,
            brewedAt: uint64(block.timestamp),
            lightfast: false
        });
        emit LotRecorded(id, plant, clothGrams);
    }

    /// @notice Set whether a lot passed its lightfastness test.
    /// @param id Lot id.
    /// @param passed True if the lot passed.
    function flagLightfast(uint256 id, bool passed) external onlyMasterDyer {
        if (id == 0 || id > _lotCount) revert NoSuchLot();
        Lot storage lot = _lots[id];
        if (lot.lightfast != passed) {
            lot.lightfast = passed;
            if (passed) {
                _lightfastCount += 1;
            } else {
                _lightfastCount -= 1;
            }
        }
        emit LightfastMarked(id, passed);
    }

    /// @notice Read a lot.
    /// @param id Lot id.
    /// @return plant Dye plant name.
    /// @return mordant Mordant name.
    /// @return clothGrams Cloth weight in grams.
    /// @return brewedAt Timestamp the lot was recorded.
    /// @return lightfast Whether the lot passed lightfast testing.
    function lotOf(uint256 id)
        external
        view
        returns (string memory plant, string memory mordant, uint16 clothGrams, uint64 brewedAt, bool lightfast)
    {
        if (id == 0 || id > _lotCount) revert NoSuchLot();
        Lot storage lot = _lots[id];
        return (lot.plant, lot.mordant, lot.clothGrams, lot.brewedAt, lot.lightfast);
    }

    /// @notice Number of lots recorded.
    function lotCount() external view returns (uint256) {
        return _lotCount;
    }

    /// @notice Number of lots currently flagged lightfast.
    function lightfastCount() external view returns (uint256) {
        return _lightfastCount;
    }
}
