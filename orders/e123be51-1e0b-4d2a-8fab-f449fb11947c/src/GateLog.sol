// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract GateLog {
    address public immutable warden;

    struct Gate {
        bytes32 name;
        uint16 minHoursBetween;
        uint256 lastOpened;
        uint256 openCount;
        address openedBy;
        bool closed;
    }

    mapping(uint256 => Gate) public gates;
    mapping(bytes32 => uint256) public gateByName;
    uint256 public gateCount;

    error NameTaken(bytes32 name);
    error BadInterval(uint16 hoursParam);
    error UnknownGate(uint256 gate);
    error TooSoon(uint256 nextAt);
    error NotWarden();
    error Closed(uint256 gate);

    event GateAdded(uint256 indexed gate, bytes32 name, uint16 minHoursBetween);
    event GateOpened(uint256 indexed gate, address indexed opener, uint256 openedAt);
    event GateClosed(uint256 indexed gate, address indexed closer);

    constructor(address _warden) {
        warden = _warden;
    }

    function addGate(bytes32 name, uint16 minHoursBetween) external returns (uint256) {
        if (gateByName[name] != 0) {
            revert NameTaken(name);
        }
        if (minHoursBetween == 0 || minHoursBetween > 240) {
            revert BadInterval(minHoursBetween);
        }

        uint256 gate = ++gateCount;
        gates[gate] = Gate({
            name: name,
            minHoursBetween: minHoursBetween,
            lastOpened: 0,
            openCount: 0,
            openedBy: address(0),
            closed: false
        });
        gateByName[name] = gate;

        emit GateAdded(gate, name, minHoursBetween);
        return gate;
    }

    function openGate(uint256 gate) external {
        Gate storage g = gates[gate];
        if (g.name == bytes32(0) && g.openCount == 0 && g.lastOpened == 0 && !gateExists(gate)) {
            revert UnknownGate(gate);
        }
        if (g.closed) {
            revert Closed(gate);
        }

        uint256 interval = uint256(g.minHoursBetween) * 1 hours;
        uint256 sinceLast = g.lastOpened == 0 ? block.timestamp : block.timestamp - g.lastOpened;

        if (g.lastOpened != 0 && sinceLast < interval) {
            revert TooSoon(g.lastOpened + interval);
        }

        g.lastOpened = block.timestamp;
        g.openCount += 1;
        g.openedBy = msg.sender;

        emit GateOpened(gate, msg.sender, block.timestamp);
    }

    function closeOut(uint256 gate) external {
        if (msg.sender != warden) {
            revert NotWarden();
        }
        Gate storage g = gates[gate];
        if (g.name == bytes32(0) && g.openCount == 0 && g.lastOpened == 0 && !gateExists(gate)) {
            revert UnknownGate(gate);
        }
        g.closed = true;
        emit GateClosed(gate, msg.sender);
    }

    function lastOpened(uint256 gate) external view returns (uint256) {
        return gates[gate].lastOpened;
    }

    function openCount(uint256 gate) external view returns (uint256) {
        return gates[gate].openCount;
    }

    function openedBy(uint256 gate) external view returns (address) {
        return gates[gate].openedBy;
    }

    function idleTooLong(uint256 gate) external view returns (bool) {
        Gate storage g = gates[gate];
        if (g.name == bytes32(0) && g.openCount == 0 && g.lastOpened == 0 && !gateExists(gate)) {
            revert UnknownGate(gate);
        }
        uint256 interval = uint256(g.minHoursBetween) * 1 hours;
        uint256 since = g.lastOpened == 0 ? block.timestamp : block.timestamp - g.lastOpened;
        return since > 3 * interval;
    }

    function gateExists(uint256 gate) internal view returns (bool) {
        return gate != 0 && gate <= gateCount && gates[gate].name != bytes32(0);
    }
}
