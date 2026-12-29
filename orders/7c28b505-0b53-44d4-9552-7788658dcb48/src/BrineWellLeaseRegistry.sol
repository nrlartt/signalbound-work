// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BrineWellLeaseRegistry
/// @notice Registers brine-sampling wells and manages time-bounded sampling leases.
contract BrineWellLeaseRegistry {
    struct Well {
        int256 latitudeE6;
        int256 longitudeE6;
        bool registered;
    }

    struct Lease {
        uint256 wellId;
        address lessee;
        uint64 startTime;
        uint64 endTime;
        bool active;
    }

    address public owner;
    uint256 public nextLeaseId;

    mapping(uint256 => Well) public wells;
    mapping(uint256 => Lease) public leases;
    mapping(uint256 => uint256[]) private wellLeases;

    event WellRegistered(uint256 indexed wellId, int256 latitudeE6, int256 longitudeE6);
    event LeaseStarted(uint256 indexed leaseId, uint256 indexed wellId, address indexed lessee, uint64 startTime, uint64 endTime);
    event LeaseEnded(uint256 indexed leaseId, uint256 indexed wellId, address indexed lessee, uint64 endTime);
    event SampleLogged(uint256 indexed leaseId, uint256 indexed wellId, address indexed lessee, string sampleId);

    error NotOwner();
    error WellAlreadyRegistered(uint256 wellId);
    error WellNotRegistered(uint256 wellId);
    error InvalidLeaseWindow();
    error LeaseOverlap(uint256 wellId, uint256 existingLeaseId);
    error LeaseNotFound(uint256 leaseId);
    error LeaseInactive(uint256 leaseId);
    error NotLessee(uint256 leaseId);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerWell(uint256 wellId, int256 latitudeE6, int256 longitudeE6) external onlyOwner {
        if (wells[wellId].registered) revert WellAlreadyRegistered(wellId);
        wells[wellId] = Well({latitudeE6: latitudeE6, longitudeE6: longitudeE6, registered: true});
        emit WellRegistered(wellId, latitudeE6, longitudeE6);
    }

    function issueLease(
        uint256 wellId,
        address lessee,
        uint64 startTime,
        uint64 duration
    ) external onlyOwner returns (uint256 leaseId) {
        if (!wells[wellId].registered) revert WellNotRegistered(wellId);
        if (lessee == address(0) || duration == 0 || startTime + duration < startTime) revert InvalidLeaseWindow();
        uint64 endTime = startTime + duration;

        uint256[] storage ids = wellLeases[wellId];
        for (uint256 i = 0; i < ids.length; i++) {
            Lease storage existing = leases[ids[i]];
            if (existing.active && startTime < existing.endTime && existing.startTime < endTime) {
                revert LeaseOverlap(wellId, ids[i]);
            }
        }

        leaseId = ++nextLeaseId;
        leases[leaseId] = Lease({
            wellId: wellId,
            lessee: lessee,
            startTime: startTime,
            endTime: endTime,
            active: true
        });
        ids.push(leaseId);
        emit LeaseStarted(leaseId, wellId, lessee, startTime, endTime);
    }

    function releaseLease(uint256 leaseId) external {
        Lease storage lease = leases[leaseId];
        if (lease.lessee == address(0)) revert LeaseNotFound(leaseId);
        if (!lease.active) revert LeaseInactive(leaseId);
        if (msg.sender != lease.lessee && msg.sender != owner) revert NotLessee(leaseId);
        lease.active = false;
        lease.endTime = uint64(block.timestamp);
        emit LeaseEnded(leaseId, lease.wellId, lease.lessee, lease.endTime);
    }

    function logSample(uint256 leaseId, string calldata sampleId) external {
        Lease storage lease = leases[leaseId];
        if (lease.lessee == address(0)) revert LeaseNotFound(leaseId);
        if (!lease.active) revert LeaseInactive(leaseId);
        if (msg.sender != lease.lessee) revert NotLessee(leaseId);
        if (block.timestamp < lease.startTime || block.timestamp > lease.endTime) revert InvalidLeaseWindow();
        emit SampleLogged(leaseId, lease.wellId, lease.lessee, sampleId);
    }

    function getWellLeases(uint256 wellId) external view returns (uint256[] memory) {
        return wellLeases[wellId];
    }
}
