// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HullCatalogue {
    address public immutable masterBuilder;
    uint256 public hullCount;
    uint256 public seaworthyCount;

    struct Hull {
        string name;
        string timber;
        uint16 lengthCm;
        uint64 launchedAt;
        bool seaworthy;
    }

    mapping(uint256 => Hull) public hulls;

    error NotMasterBuilder();
    error BadName();
    error BadTimber();
    error BadLength();
    error NoSuchHull();

    event HullRecorded(uint256 indexed id, string name, uint16 lengthCm);
    event SeaworthyUpdated(uint256 indexed id, bool status);

    constructor() {
        masterBuilder = msg.sender;
    }

    function recordHull(string calldata name, string calldata timber, uint16 lengthCm) external {
        if (msg.sender != masterBuilder) revert NotMasterBuilder();
        if (bytes(name).length < 2 || bytes(name).length > 32) revert BadName();
        if (bytes(timber).length < 2 || bytes(timber).length > 20) revert BadTimber();
        if (lengthCm < 200 || lengthCm > 1500) revert BadLength();

        uint256 id = ++hullCount;
        hulls[id] = Hull({
            name: string(name),
            timber: string(timber),
            lengthCm: lengthCm,
            launchedAt: uint64(block.timestamp),
            seaworthy: false
        });

        emit HullRecorded(id, name, lengthCm);
    }

    function markSeaworthy(uint256 id, bool status) external {
        if (msg.sender != masterBuilder) revert NotMasterBuilder();
        Hull storage hull = hulls[id];
        if (bytes(hull.name).length == 0) revert NoSuchHull();

        bool wasSeaworthy = hull.seaworthy;
        if (wasSeaworthy != status) {
            hull.seaworthy = status;
            if (status) {
                seaworthyCount += 1;
            } else {
                require(seaworthyCount > 0, "seaworthyCount underflow");
                seaworthyCount -= 1;
            }
            emit SeaworthyUpdated(id, status);
        }
    }

    function hullOf(uint256 id) external view returns (string memory name, string memory timber, uint16 lengthCm, uint64 launchedAt, bool seaworthy) {
        Hull storage hull = hulls[id];
        if (bytes(hull.name).length == 0) revert NoSuchHull();
        return (hull.name, hull.timber, hull.lengthCm, hull.launchedAt, hull.seaworthy);
    }
}