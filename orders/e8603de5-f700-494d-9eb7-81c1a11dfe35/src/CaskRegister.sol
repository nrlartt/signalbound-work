// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CaskRegister
/// @dev Tracks oak casks of cider from filling to bottling.
contract CaskRegister {
    /// @dev The cellarer address authorized to perform all operations.
    address public cellarer;

    /// @dev Minimum ageing in days per variety: bittersweet, sharp, sweet.
    uint256 private constant MIN_AGE_0 = 120;
    uint256 private constant MIN_AGE_1 = 90;
    uint256 private constant MIN_AGE_2 = 60;

    /// @dev Maximum volume per cask in litres.
    uint32 private constant MAX_VOLUME = 225;

    /// @dev Cask information.
    struct Cask {
        uint8 variety;
        uint32 litres;
        uint64 filledAt;
        uint64 readyAt;
    }

    /// @dev Casks by number.
    mapping(uint16 => Cask) private _casks;

    /// @dev Total litres bottled by variety.
    mapping(uint8 => uint32) public bottledLitres;

    /// @dev Custom errors.
    error NotCellarer(address caller);
    error InUse(uint16 cask);
    error BadCask(uint16 cask);
    error BadVariety(uint8 variety);
    error BadVolume(uint32 litres);
    error Empty(uint16 cask);
    error TooYoung(uint256 readyAt);
    error Overfill(uint16 cask, uint32 litres);

    /// @dev Events.
    event Filled(uint16 indexed cask, uint8 variety, uint32 litres);
    event ToppedUp(uint16 indexed cask, uint32 litres);
    event Bottled(uint16 indexed cask, uint8 variety, uint32 litres);

    /// @dev Revert if caller is not the cellarer.
    modifier onlyCellarer() {
        if (msg.sender != cellarer) {
            revert NotCellarer(msg.sender);
        }
        _;
    }

    /// @dev Constructor sets the initial cellarer.
    /// @param initialCellarer The address of the cellarer.
    constructor(address initialCellarer) {
        cellarer = initialCellarer;
    }

    /// @dev Fill a cask with cider.
    /// @param cask Cask number 1-64.
    /// @param variety 0 = bittersweet, 1 = sharp, 2 = sweet.
    /// @param litres Volume in litres 1-225.
    function fill(uint16 cask, uint8 variety, uint32 litres) public onlyCellarer {
        if (cask == 0 || cask > 64) {
            revert BadCask(cask);
        }
        if (variety > 2) {
            revert BadVariety(variety);
        }
        if (litres == 0 || litres > MAX_VOLUME) {
            revert BadVolume(litres);
        }
        if (_casks[cask].litres != 0) {
            revert InUse(cask);
        }

        uint64 readyTime;
        if (variety == 0) {
            readyTime = uint64(block.timestamp) + uint64(MIN_AGE_0 * 1 days);
        } else if (variety == 1) {
            readyTime = uint64(block.timestamp) + uint64(MIN_AGE_1 * 1 days);
        } else {
            readyTime = uint64(block.timestamp) + uint64(MIN_AGE_2 * 1 days);
        }

        _casks[cask] = Cask({
            variety: variety,
            litres: litres,
            filledAt: uint64(block.timestamp),
            readyAt: readyTime
        });

        emit Filled(cask, variety, litres);
    }

    /// @dev Bottle a cask of cider.
    /// @param cask Cask number to bottle.
    function bottle(uint16 cask) public onlyCellarer {
        if (_casks[cask].litres == 0) {
            revert Empty(cask);
        }
        if (block.timestamp < _casks[cask].readyAt) {
            revert TooYoung(_casks[cask].readyAt);
        }

        bottledLitres[_casks[cask].variety] += _casks[cask].litres;

        emit Bottled(cask, _casks[cask].variety, _casks[cask].litres);

        delete _casks[cask];
    }

    /// @dev Add cider to a filled cask without changing its fill time.
    /// @param cask Cask number.
    /// @param litres Additional litres.
    function topUp(uint16 cask, uint32 litres) public onlyCellarer {
        if (_casks[cask].litres == 0) {
            revert Empty(cask);
        }

        uint32 newVolume = _casks[cask].litres + litres;
        if (newVolume > MAX_VOLUME) {
            revert Overfill(cask, newVolume);
        }

        _casks[cask].litres = newVolume;

        emit ToppedUp(cask, litres);
    }

    /// @dev Get cask details.
    function caskOf(uint16 cask)
        public
        view
        returns (uint8 variety, uint32 litres, uint64 filledAt, uint64 readyAt)
    {
        Cask storage c = _casks[cask];
        return (c.variety, c.litres, c.filledAt, c.readyAt);
    }

    /// @dev Get cask numbers ready to bottle now, ascending.
    /// @return Cask numbers with litres > 0 and block.timestamp >= readyAt.
    function readyCasks() public view returns (uint16[] memory) {
        uint16[] memory result = new uint16[](64);
        uint256 count = 0;

        for (uint16 i = 1; i <= 64; i++) {
            if (_casks[i].litres != 0 && block.timestamp >= _casks[i].readyAt) {
                result[count] = i;
                count++;
            }
        }

        if (count < 64) {
            uint16[] memory trimmed = new uint16[](count);
            for (uint256 i = 0; i < count; i++) {
                trimmed[i] = result[i];
            }
            return trimmed;
        }
        return result;
    }
}