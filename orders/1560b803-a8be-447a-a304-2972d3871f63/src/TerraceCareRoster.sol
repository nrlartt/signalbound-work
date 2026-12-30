// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TerraceCareRoster {
    address public coordinator;

    struct Shift {
        uint256 section;
        uint256 date;
        uint8 capacity;
        bool closed;
        address[] volunteers;
    }

    uint256 public nextShiftId;
    mapping(uint256 => Shift) private shifts;
    mapping(address => uint256[]) private volunteerShifts;

    event SectionRegistered(uint256 indexed section);
    event ShiftOpened(uint256 indexed shiftId, uint256 indexed section, uint256 date, uint8 capacity);
    event Joined(uint256 indexed shiftId, address indexed volunteer);
    event Withdrawn(uint256 indexed shiftId, address indexed volunteer);
    event ShiftClosed(uint256 indexed shiftId);

    error NotCoordinator();
    error InvalidSection();
    error SectionAlreadyRegistered();
    error InvalidCapacity();
    error ShiftNotFound();
    error ShiftClosedError();
    error AlreadyJoined();
    error CapacityFull();
    error TooManyUpcoming();
    error WithdrawalDeadlinePassed();
    error NotVolunteer();

    constructor(address coordinator_) {
        coordinator = coordinator_;
    }

    modifier onlyCoordinator() {
        if (msg.sender != coordinator) revert NotCoordinator();
        _;
    }

    function registerSection(uint256 section) external onlyCoordinator {
        if (section < 1 || section > 12) revert InvalidSection();
        // track via a simple bool map
        if (registered[section]) revert SectionAlreadyRegistered();
        registered[section] = true;
        emit SectionRegistered(section);
    }

    mapping(uint256 => bool) public registered;

    function openShift(uint256 section, uint256 date, uint8 capacity) external onlyCoordinator returns (uint256 shiftId) {
        if (!registered[section]) revert InvalidSection();
        if (capacity < 1 || capacity > 8) revert InvalidCapacity();
        shiftId = nextShiftId++;
        Shift storage s = shifts[shiftId];
        s.section = section;
        s.date = date;
        s.capacity = capacity;
        emit ShiftOpened(shiftId, section, date, capacity);
    }

    function joinShift(uint256 shiftId) external {
        Shift storage s = shifts[shiftId];
        if (s.capacity == 0 && shiftId >= nextShiftId) revert ShiftNotFound();
        if (s.closed) revert ShiftClosedError();
        if (s.capacity == 0) revert ShiftNotFound();
        // check already joined
        for (uint256 i = 0; i < s.volunteers.length; i++) {
            if (s.volunteers[i] == msg.sender) revert AlreadyJoined();
        }
        if (s.volunteers.length >= s.capacity) revert CapacityFull();
        // count upcoming shifts
        uint256 upcoming = countUpcoming(msg.sender);
        if (upcoming >= 2) revert TooManyUpcoming();
        s.volunteers.push(msg.sender);
        volunteerShifts[msg.sender].push(shiftId);
        emit Joined(shiftId, msg.sender);
    }

    function withdraw(uint256 shiftId) external {
        Shift storage s = shifts[shiftId];
        if (s.capacity == 0) revert ShiftNotFound();
        if (block.timestamp >= s.date - 1 days) revert WithdrawalDeadlinePassed();
        int256 idx = -1;
        for (uint256 i = 0; i < s.volunteers.length; i++) {
            if (s.volunteers[i] == msg.sender) { idx = int256(i); break; }
        }
        if (idx < 0) revert NotVolunteer();
        // remove from volunteers
        uint256 iu = uint256(idx);
        s.volunteers[iu] = s.volunteers[s.volunteers.length - 1];
        s.volunteers.pop();
        // remove from volunteerShifts
        uint256[] storage arr = volunteerShifts[msg.sender];
        for (uint256 j = 0; j < arr.length; j++) {
            if (arr[j] == shiftId) {
                arr[j] = arr[arr.length - 1];
                arr.pop();
                break;
            }
        }
        emit Withdrawn(shiftId, msg.sender);
    }

    function closeShift(uint256 shiftId) external onlyCoordinator {
        Shift storage s = shifts[shiftId];
        if (s.capacity == 0) revert ShiftNotFound();
        s.closed = true;
        emit ShiftClosed(shiftId);
    }

    function getVolunteers(uint256 shiftId) external view returns (address[] memory) {
        return shifts[shiftId].volunteers;
    }

    function countUpcoming(address volunteer) public view returns (uint256) {
        uint256 c = 0;
        uint256[] memory arr = volunteerShifts[volunteer];
        for (uint256 i = 0; i < arr.length; i++) {
            Shift storage s = shifts[arr[i]];
            if (!s.closed && block.timestamp < s.date) {
                c++;
            }
        }
        return c;
    }
}
