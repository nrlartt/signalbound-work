pragma solidity 0.8.24;

contract LoomSchedule {
    address public immutable steward;

    uint16 public _registeredCount;

    struct Loom {
        bool exists;
        uint8 maxDays;
        address occupant;
        uint64 endsAt;
    }

    mapping(uint8 => Loom) public looms;

    error NotSteward();
    error BadLoom();
    error BadLimit();
    error LoomExists();
    error UnknownLoom();
    error LoomBusy();
    error BadDuration();
    error NotAllowed();
    error NotBooked();

    event LoomRegistered(uint8 indexed loomId, uint8 maxDays);
    event Booked(uint8 indexed loomId, address indexed weaver, uint64 endsAt);
    event Released(uint8 indexed loomId, address indexed by);

    constructor() {
        steward = msg.sender;
    }

    function registerLoom(uint8 loomId, uint8 maxDays) external {
        if (msg.sender != steward) revert NotSteward();
        if (loomId < 1 || loomId > 16) revert BadLoom();
        if (maxDays < 1 || maxDays > 30) revert BadLimit();
        if (looms[loomId].exists) revert LoomExists();

        looms[loomId] = Loom({
            exists: true,
            maxDays: maxDays,
            occupant: address(0),
            endsAt: 0
        });
        _registeredCount++;
        emit LoomRegistered(loomId, maxDays);
    }

    function book(uint8 loomId, uint8 durationDays) external {
        Loom storage l = looms[loomId];
        if (!l.exists) revert UnknownLoom();
        if (address(l.occupant) != address(0)) revert LoomBusy();
        if (durationDays < 1 || durationDays > l.maxDays) revert BadDuration();

        l.occupant = msg.sender;
        l.endsAt = uint64(block.timestamp + uint64(durationDays) * 1 days);
        emit Booked(loomId, msg.sender, l.endsAt);
    }

    function release(uint8 loomId) external {
        Loom storage l = looms[loomId];
        if (!l.exists) revert UnknownLoom();
        if (address(l.occupant) == address(0)) revert NotBooked();
        if (msg.sender != l.occupant && msg.sender != steward && block.timestamp < l.endsAt) revert NotAllowed();

        address by = l.occupant;
        l.occupant = address(0);
        l.endsAt = 0;
        emit Released(loomId, by);
    }

    function loomOf(uint8 loomId) external view returns (bool exists, uint8 maxDays, address occupant, uint64 endsAt) {
        Loom storage l = looms[loomId];
        return (l.exists, l.maxDays, l.occupant, l.endsAt);
    }

    function isFree(uint8 loomId) external view returns (bool free) {
        Loom storage l = looms[loomId];
        free = l.exists && address(l.occupant) == address(0);
    }

    function registeredCount() external view returns (uint16 count) {
        count = _registeredCount;
    }
}