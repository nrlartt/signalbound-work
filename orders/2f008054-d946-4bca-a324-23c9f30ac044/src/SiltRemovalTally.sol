// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SiltRemovalTally
/// @notice Public tally of dredged river segments for a Dujiangyan-inspired waterworks.
contract SiltRemovalTally {
    struct Clearance {
        uint8 segment;
        uint256 cubicMetres;
        uint256 bedDepthCm;
        address clerk;
        uint256 time;
        string annotation;
    }

    address public surveyor;
    mapping(address => bool) public isClerk;
    Clearance[] private clearances;
    mapping(uint8 => uint256) public segmentTotalCubicMetres;

    event ClerkAuthorized(address indexed clerk);
    event ClerkRevoked(address indexed clerk);
    event ClearanceRecorded(
        uint256 indexed id,
        uint8 indexed segment,
        uint256 cubicMetres,
        uint256 bedDepthCm,
        address indexed clerk,
        uint256 time
    );
    event ClearanceAnnotated(uint256 indexed id, address indexed clerk, string annotation);

    error NotSurveyor();
    error NotClerk();
    error InvalidSegment();
    error ZeroAmount();
    error ZeroDepth();
    error UnknownClearance();

    constructor() {
        surveyor = msg.sender;
    }

    modifier onlySurveyor() {
        if (msg.sender != surveyor) revert NotSurveyor();
        _;
    }

    modifier onlyClerk() {
        if (!isClerk[msg.sender]) revert NotClerk();
        _;
    }

    function authorizeClerk(address clerk) external onlySurveyor {
        isClerk[clerk] = true;
        emit ClerkAuthorized(clerk);
    }

    function revokeClerk(address clerk) external onlySurveyor {
        isClerk[clerk] = false;
        emit ClerkRevoked(clerk);
    }

    function recordClearance(
        uint8 segment,
        uint256 cubicMetres,
        uint256 bedDepthCm
    ) external onlyClerk returns (uint256 id) {
        if (segment < 1 || segment > 40) revert InvalidSegment();
        if (cubicMetres == 0) revert ZeroAmount();
        if (bedDepthCm == 0) revert ZeroDepth();

        id = clearances.length;
        clearances.push(
            Clearance({
                segment: segment,
                cubicMetres: cubicMetres,
                bedDepthCm: bedDepthCm,
                clerk: msg.sender,
                time: block.timestamp,
                annotation: ""
            })
        );
        segmentTotalCubicMetres[segment] += cubicMetres;
        emit ClearanceRecorded(id, segment, cubicMetres, bedDepthCm, msg.sender, block.timestamp);
    }

    function annotateClearance(uint256 id, string calldata annotation) external onlyClerk {
        if (id >= clearances.length) revert UnknownClearance();
        clearances[id].annotation = annotation;
        emit ClearanceAnnotated(id, msg.sender, annotation);
    }

    function clearanceCount() external view returns (uint256) {
        return clearances.length;
    }

    function getClearance(uint256 id) external view returns (Clearance memory) {
        if (id >= clearances.length) revert UnknownClearance();
        return clearances[id];
    }

    function segmentTotal(uint8 segment) external view returns (uint256) {
        if (segment < 1 || segment > 40) revert InvalidSegment();
        return segmentTotalCubicMetres[segment];
    }

    /// @notice Returns the ten deepest recorded beds, ranking all clearances by bedDepthCm.
    function tenDeepestBeds() external view returns (Clearance[10] memory deepest) {
        uint256 count = clearances.length;
        uint256 limit = count < 10 ? count : 10;

        uint256[] memory order = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            order[i] = i;
        }

        for (uint256 i = 1; i < count; i++) {
            uint256 key = order[i];
            uint256 j = i;
            while (j > 0 && clearances[order[j - 1]].bedDepthCm < clearances[key].bedDepthCm) {
                order[j] = order[j - 1];
                unchecked {
                    --j;
                }
            }
            order[j] = key;
        }

        for (uint256 i = 0; i < limit; i++) {
            deepest[i] = clearances[order[i]];
        }
    }
}
