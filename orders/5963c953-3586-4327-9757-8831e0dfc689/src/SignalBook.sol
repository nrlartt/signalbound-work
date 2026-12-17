pragma solidity 0.8.24;

contract SignalBook {
    address public immutable owner;
    bool public paused;
    uint256 public entryCount;

    struct Entry {
        address author;
        string message;
    }

    mapping(uint256 => Entry) private _entries;

    error IsPaused();
    error EmptyMessage();
    error MessageTooLong();
    error NotOwner();
    error UnknownEntry();

    event Posted(uint256 indexed id, address indexed author, string message);
    event Removed(uint256 indexed id, address indexed by);
    event PausedChanged(bool paused);

    constructor() {
        owner = msg.sender;
        paused = false;
        entryCount = 0;
    }

    function post(string calldata message) external {
        if (paused) {
            revert IsPaused();
        }
        if (bytes(message).length == 0) {
            revert EmptyMessage();
        }
        if (bytes(message).length > 140) {
            revert MessageTooLong();
        }

        uint256 id = entryCount + 1;
        _entries[id] = Entry({author: msg.sender, message: string(message)});
        entryCount = id;

        emit Posted(id, msg.sender, string(message));
    }

    function remove(uint256 id) external {
        if (msg.sender != owner) {
            revert NotOwner();
        }

        Entry storage entry = _entries[id];
        if (entry.author == address(0)) {
            revert UnknownEntry();
        }

        entry.author = address(0);
        entry.message = "";

        emit Removed(id, msg.sender);
    }

    function setPaused(bool value) external {
        if (msg.sender != owner) {
            revert NotOwner();
        }

        paused = value;

        emit PausedChanged(value);
    }

    function entryOf(uint256 id) external view returns (address author, string memory message) {
        Entry storage entry = _entries[id];
        if (entry.author == address(0)) {
            return (address(0), "");
        }
        return (entry.author, entry.message);
    }
}
