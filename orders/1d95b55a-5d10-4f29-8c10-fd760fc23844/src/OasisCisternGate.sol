// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract OasisCisternGate {
    enum Band { Ridge, MidTerrace, ValleyGrove }

    error NotOwner();
    error InvalidBand();
    error InvalidAmount();
    error QuotaExceeded();
    error EpochCapExceeded();
    error DroughtLocked();
    error InsufficientReserve();
    error BelowMinimumBuffer();

    event QuotaSet(Band indexed band, uint256 quotaLiters);
    event EpochCapSet(Band indexed band, uint256 capLiters);
    event MinimumBufferSet(uint256 minimumBufferLiters);
    event ReserveDeposited(address indexed depositor, uint256 liters, uint256 reserveLiters);
    event EpochAdvanced(uint256 indexed epoch);
    event DroughtLockSet(bool locked);
    event WaterReleaseReceipt(
        Band indexed band,
        uint256 indexed epoch,
        address indexed recipient,
        uint256 liters,
        uint256 reserveLitersAfter
    );

    address public owner;
    uint256 public reserveLiters;
    uint256 public minimumBufferLiters;
    uint256 public epoch;
    bool public droughtLocked;

    mapping(Band => uint256) public quotaLiters;
    mapping(Band => uint256) public epochCapLiters;
    mapping(Band => mapping(uint256 => uint256)) public epochUsageLiters;

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(uint256 initialMinimumBufferLiters) {
        owner = msg.sender;
        minimumBufferLiters = initialMinimumBufferLiters;
    }

    function setQuota(Band band, uint256 liters) external onlyOwner {
        if (uint256(band) > uint256(Band.ValleyGrove)) revert InvalidBand();
        quotaLiters[band] = liters;
        emit QuotaSet(band, liters);
    }

    function setEpochCap(Band band, uint256 liters) external onlyOwner {
        if (uint256(band) > uint256(Band.ValleyGrove)) revert InvalidBand();
        epochCapLiters[band] = liters;
        emit EpochCapSet(band, liters);
    }

    function setMinimumBuffer(uint256 liters) external onlyOwner {
        minimumBufferLiters = liters;
        emit MinimumBufferSet(liters);
    }

    function depositReserve(uint256 liters) external {
        if (liters == 0) revert InvalidAmount();
        reserveLiters += liters;
        emit ReserveDeposited(msg.sender, liters, reserveLiters);
    }

    function advanceEpoch() external onlyOwner {
        epoch += 1;
        emit EpochAdvanced(epoch);
    }

    function setDroughtLock(bool locked) external onlyOwner {
        droughtLocked = locked;
        emit DroughtLockSet(locked);
    }

    function drawdown(Band band, uint256 liters, address recipient) external onlyOwner {
        if (uint256(band) > uint256(Band.ValleyGrove)) revert InvalidBand();
        if (liters == 0) revert InvalidAmount();
        if (droughtLocked) revert DroughtLocked();
        if (liters > quotaLiters[band]) revert QuotaExceeded();

        uint256 used = epochUsageLiters[band][epoch] + liters;
        if (used > epochCapLiters[band]) revert EpochCapExceeded();

        if (liters > reserveLiters) revert InsufficientReserve();
        uint256 reserveAfter = reserveLiters - liters;
        if (reserveAfter < minimumBufferLiters) {
            droughtLocked = true;
            emit DroughtLockSet(true);
        }

        epochUsageLiters[band][epoch] = used;
        reserveLiters = reserveAfter;
        emit WaterReleaseReceipt(band, epoch, recipient, liters, reserveAfter);
    }
}
