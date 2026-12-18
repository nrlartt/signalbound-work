pragma solidity 0.8.24;

contract KilnQueue {
    address public immutable kilnMaster;

    error NotKilnMaster();
    error BadCone();
    error BadCapacity();
    error BadShelves();
    error KilnFull();
    error AlreadyBooked();
    error NotBooked();
    error CycleSealed();
    error NoSuchCycle();

    struct Cycle {
        uint8 cone;
        uint16 capacity;
        uint16 used;
        bool isSealed;
    }

    mapping(uint256 => Cycle) public cycles;
    mapping(uint256 => mapping(address => uint16)) public bookings;
    uint256 public cycleCount;

    event CycleOpened(uint256 indexed id, uint8 cone, uint16 capacity);
    event Reserved(uint256 indexed id, address indexed potter, uint16 shelves);
    event Cancelled(uint256 indexed id, address indexed potter, uint16 shelves);
    event Sealed(uint256 indexed id);

    constructor() {
        kilnMaster = msg.sender;
    }

    function openCycle(uint8 cone, uint16 capacity) external {
        if (msg.sender != kilnMaster) revert NotKilnMaster();
        if (cone != 4 && cone != 6 && cone != 10) revert BadCone();
        if (capacity == 0 || capacity > 200) revert BadCapacity();

        uint256 id = ++cycleCount;
        cycles[id] = Cycle({cone: cone, capacity: capacity, used: 0, isSealed: false});
        emit CycleOpened(id, cone, capacity);
    }

    function reserve(uint256 cycleId, uint16 shelves) external {
        Cycle storage c = cycles[cycleId];
        if (c.cone == 0 && c.capacity == 0 && c.used == 0 && !c.isSealed) revert NoSuchCycle();
        if (c.isSealed) revert CycleSealed();
        if (shelves == 0 || shelves > 10) revert BadShelves();
        if (bookings[cycleId][msg.sender] > 0) revert AlreadyBooked();
        if (c.used + shelves > c.capacity) revert KilnFull();

        c.used += shelves;
        bookings[cycleId][msg.sender] = shelves;
        emit Reserved(cycleId, msg.sender, shelves);
    }

    function cancel(uint256 cycleId) external {
        Cycle storage c = cycles[cycleId];
        if (c.cone == 0 && c.capacity == 0 && c.used == 0 && !c.isSealed) revert NoSuchCycle();
        if (c.isSealed) revert CycleSealed();
        uint16 shelves = bookings[cycleId][msg.sender];
        if (shelves == 0) revert NotBooked();

        c.used -= shelves;
        bookings[cycleId][msg.sender] = 0;
        emit Cancelled(cycleId, msg.sender, shelves);
    }

    function seal(uint256 cycleId) external {
        if (msg.sender != kilnMaster) revert NotKilnMaster();
        Cycle storage c = cycles[cycleId];
        if (c.cone == 0 && c.capacity == 0 && c.used == 0 && !c.isSealed) revert NoSuchCycle();
        c.isSealed = true;
        emit Sealed(cycleId);
    }

    function cycleOf(uint256 cycleId) external view returns (uint8 cone, uint16 capacity, uint16 used, bool isSealed) {
        Cycle storage c = cycles[cycleId];
        if (c.cone == 0 && c.capacity == 0 && c.used == 0 && !c.isSealed) revert NoSuchCycle();
        return (c.cone, c.capacity, c.used, c.isSealed);
    }

    function bookingOf(uint256 cycleId, address potter) external view returns (uint16) {
        Cycle storage c = cycles[cycleId];
        if (c.cone == 0 && c.capacity == 0 && c.used == 0 && !c.isSealed) revert NoSuchCycle();
        return bookings[cycleId][potter];
    }
}
