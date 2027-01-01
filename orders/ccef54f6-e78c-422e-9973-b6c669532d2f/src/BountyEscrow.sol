// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BountyEscrow {
    error ZeroValue();
    error Unauthorized();
    error AlreadySettled();
    error NotExpired();

    event BountyCreated(uint256 indexed bountyId, address indexed sponsor, bytes32 taskHash, uint256 amount);
    event BountyAwarded(uint256 indexed bountyId, address indexed winner, uint256 amount);
    event BountyRefunded(uint256 indexed bountyId, address indexed sponsor, uint256 amount);

    struct Bounty {
        address payable sponsor;
        bytes32 taskHash;
        uint256 amount;
        bool settled;
        uint256 createdAt;
    }

    address public immutable arbiter;
    uint256 public bountyCount;
    mapping(uint256 => Bounty) public bounties;

    uint256 public constant EXPIRY = 7 days;

    uint256 private _locked;
    modifier reentrancyGuard() {
        require(_locked == 0, "reentrant");
        _locked = 1;
        _;
        _locked = 0;
    }

    constructor() {
        arbiter = msg.sender;
    }

    function createBounty(bytes32 taskHash) external payable {
        if (msg.value == 0) revert ZeroValue();
        uint256 id = bountyCount++;
        bounties[id] = Bounty({
            sponsor: payable(msg.sender),
            taskHash: taskHash,
            amount: msg.value,
            settled: false,
            createdAt: block.timestamp
        });
        emit BountyCreated(id, msg.sender, taskHash, msg.value);
    }

    function awardBounty(uint256 bountyId, address payable winner) external reentrancyGuard {
        Bounty storage b = bounties[bountyId];
        if (b.sponsor == address(0)) revert AlreadySettled();
        if (msg.sender != arbiter && msg.sender != b.sponsor) revert Unauthorized();
        if (b.settled) revert AlreadySettled();
        b.settled = true;
        uint256 amount = b.amount;
        (bool ok, ) = winner.call{value: amount}(new bytes(0));
        require(ok, "transfer failed");
        emit BountyAwarded(bountyId, winner, amount);
    }

    function refundBounty(uint256 bountyId) external reentrancyGuard {
        Bounty storage b = bounties[bountyId];
        if (b.sponsor == address(0)) revert AlreadySettled();
        if (msg.sender != b.sponsor) revert Unauthorized();
        if (b.settled) revert AlreadySettled();
        if (block.timestamp < b.createdAt + EXPIRY) revert NotExpired();
        b.settled = true;
        uint256 amount = b.amount;
        (bool ok, ) = b.sponsor.call{value: amount}(new bytes(0));
        require(ok, "transfer failed");
        emit BountyRefunded(bountyId, b.sponsor, amount);
    }
}
