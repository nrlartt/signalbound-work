// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title HymnIndex
 * @dev Lets choir members register the metre of a hymn tune so others can match
 * texts to tunes. No owner, no payable functions, no constructor arguments.
 */
contract HymnIndex {
    /// @dev Emitted when a new tune is added to the index.
    event TuneAdded(uint256 indexed n, bytes32 indexed nameHash, address adder);

    /// @dev Reverted when a nameHash of zero is supplied.
    error NoName();
    /// @dev Reverted when a metre has fewer than 2 or more than 8 lines.
    error BadLength();
    /// @dev Reverted when a metre line has fewer than 4 or more than 14 syllables.
    /// @param index the zero-based line index that failed validation.
    error BadLine(uint256 index);
    /// @dev Reverted when the same nameHash is added twice.
    error Duplicate();
    /// @dev Reverted when a tune number does not exist.
    error UnknownTune();

    /// @dev Number of tunes registered so far.
    uint256 public tuneCount;

    /// @dev Mapping from nameHash to its tune number (0 means absent).
    mapping(bytes32 => uint256) public numberOf;

    /// @dev Tune storage indexed by tune number starting at 1.
    mapping(uint256 => Tune) public tunes;

    /// @dev A registered hymn tune.
    struct Tune {
        address adder;
        uint256 time;
        bytes32 nameHash;
        uint8[] metre;
    }

    /// @dev Initializes the index so tuneCount starts at 0 and the first tune
    /// number assigned by addTune is 1.
    constructor() {
        tuneCount = 0;
    }

    /// @dev Registers a hymn tune metre.
    /// @param nameHash the hash of the tune name; must be non-zero.
    /// @param metre syllables per line; 2..8 lines, each 4..14 syllables.
    /// @return n the tune number, starting from 1.
    function addTune(bytes32 nameHash, uint8[] calldata metre) public returns (uint256 n) {
        if (nameHash == bytes32(0)) {
            revert NoName();
        }

        if (numberOf[nameHash] != 0) {
            revert Duplicate();
        }

        uint256 lines = metre.length;
        if (lines < 2 || lines > 8) {
            revert BadLength();
        }

        for (uint256 i = 0; i < lines; i++) {
            if (metre[i] < 4 || metre[i] > 14) {
                revert BadLine(uint256(i));
            }
        }

        n = ++tuneCount;
        tunes[n] = Tune({
            adder: msg.sender,
            time: block.timestamp,
            nameHash: nameHash,
            metre: uint8[](metre)
        });
        numberOf[nameHash] = n;

        emit TuneAdded(n, nameHash, msg.sender);
    }

    /// @dev Returns the tune stored at number n.
    /// @param n the tune number.
    /// @return adder the address that added the tune.
    /// @return time the block timestamp when the tune was added.
    /// @return nameHash the hash of the tune name.
    /// @return metre the syllables per line.
    function tuneOf(uint256 n) public view returns (address adder, uint256 time, bytes32 nameHash, uint8[] memory metre) {
        if (n == 0 || n > tuneCount) {
            revert UnknownTune();
        }

        Tune storage t = tunes[n];
        return (t.adder, t.time, t.nameHash, t.metre);
    }
}