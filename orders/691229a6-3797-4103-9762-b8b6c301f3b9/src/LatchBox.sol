// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title LatchBox
 * @dev A commit-and-reveal note store with no ETH handling.
 * Users seal a digest with a future opening time, later open by revealing
 * a preimage whose keccak256 matches the sealed digest.
 */
contract LatchBox {
    /// @dev Emitted when a note is sealed.
    event Sealed(uint256 indexed id, address indexed sealer, bytes32 digest, uint40 openAt);

    /// @dev Emitted when a note is opened.
    event Opened(uint256 indexed id, address indexed opener, uint256 size);

    /// @dev Reverted when sealing with a zero digest.
    error EmptyDigest();

    /// @dev Reverted when openAt is not later than block.timestamp.
    error TooEarlyToSeal();

    /// @dev Reverted when opening before openAt.
    error NotYet();

    /// @dev Reverted when opening an already opened note.
    error AlreadyOpen();

    /// @dev Reverted when the preimage hash does not match the digest.
    error WrongPreimage();

    /// @dev Reverted when the note id does not exist.
    error UnknownNote();

    /// @dev The next note id to assign.
    uint256 public nextId;

    /// @dev Total number of notes sealed.
    uint256 public noteCount;

    /// @dev Note details keyed by id.
    mapping(uint256 => Note) public notes;

    /// @dev A sealed note.
    struct Note {
        address sealer;
        bytes32 digest;
        uint40 openAt;
        bool opened;
        address opener;
        uint256 openedAt;
        bytes32 preimageHash;
    }

    /// @dev Seal a digest to be opened at or after openAt.
    /// @param digest The keccak256 of the preimage to commit to.
    /// @param openAt The earliest timestamp at which the note may be opened.
    /// @return id The assigned note id, starting at 1.
    function seal(bytes32 digest, uint40 openAt) public returns (uint256 id) {
        if (digest == bytes32(0)) {
            revert EmptyDigest();
        }
        if (openAt <= uint40(block.timestamp)) {
            revert TooEarlyToSeal();
        }

        id = nextId + 1;
        nextId = id;
        noteCount = id;

        notes[id] = Note({
            sealer: msg.sender,
            digest: digest,
            openAt: openAt,
            opened: false,
            opener: address(0),
            openedAt: 0,
            preimageHash: bytes32(0)
        });

        emit Sealed(id, msg.sender, digest, openAt);
    }

    /// @dev Open a sealed note by revealing its preimage.
    /// @param id The note id.
    /// @param preimage The preimage whose keccak256 must equal the sealed digest.
    function open(uint256 id, bytes calldata preimage) public {
        Note storage note = notes[id];

        if (note.sealer == address(0) && id != 0) {
            revert UnknownNote();
        }
        if (block.timestamp < note.openAt) {
            revert NotYet();
        }
        if (note.opened) {
            revert AlreadyOpen();
        }
        if (keccak256(preimage) != note.digest) {
            revert WrongPreimage();
        }

        note.opened = true;
        note.opener = msg.sender;
        note.openedAt = block.timestamp;
        note.preimageHash = keccak256(preimage);

        emit Opened(id, msg.sender, preimage.length);
    }

    /// @dev Get the full details of a note.
    /// @param id The note id.
    /// @return sealer The address that sealed the note.
    /// @return digest The sealed digest.
    /// @return openAt The earliest opening timestamp.
    /// @return opened Whether the note has been opened.
    /// @return opener The address that opened the note, if any.
    function note(uint256 id)
        public
        view
        returns (
            address sealer,
            bytes32 digest,
            uint40 openAt,
            bool opened,
            address opener
        )
    {
        Note storage n = notes[id];
        return (n.sealer, n.digest, n.openAt, n.opened, n.opener);
    }
}