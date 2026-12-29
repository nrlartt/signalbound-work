// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./CrewRoll.sol";

/// @title ShiftBook - winter maintenance segment claims
/// @notice Lets member crews claim numbered river segments for one winter maintenance season.
contract ShiftBook {
    /// @notice The immutable crew roll used for membership checks.
    CrewRoll public immutable crewRoll;

    /// @notice The single winter maintenance season identifier.
    uint256 public constant SEASON = 1;

    /// @notice Total number of claims ever created.
    uint256 public claimCount;

    /// @notice A claim on a numbered river segment.
    /// @param id The claim identifier.
    /// @param claimer The crew currently responsible for the claim.
    /// @param segment The numbered river segment.
    /// @param deadline The timestamp after which the claim may be taken over.
    /// @param cosigner The crew that co-signed completion.
    /// @param completed Whether the claim has been completed.
    /// @param open Whether the claim is still open.
    struct Claim {
        uint256 id;
        address claimer;
        uint256 segment;
        uint256 deadline;
        address cosigner;
        bool completed;
        bool open;
    }

    /// @notice Claims by id.
    mapping(uint256 => Claim) public claims;

    /// @notice The open claim id for a crew, or zero if none.
    mapping(address => uint256) public openClaimOf;

    /// @notice Emitted when a crew claims a segment.
    /// @param id The claim identifier.
    /// @param crew The claiming crew.
    /// @param segment The numbered river segment.
    /// @param deadline The claim deadline.
    event Claimed(uint256 indexed id, address indexed crew, uint256 segment, uint256 deadline);

    /// @notice Emitted when a claim is co-signed and completed.
    /// @param id The claim identifier.
    /// @param cosigner The co-signing crew.
    event Completed(uint256 indexed id, address indexed cosigner);

    /// @notice Emitted when an overdue open claim is taken over.
    /// @param id The claim identifier.
    /// @param newCrew The crew that took over the claim.
    event TakenOver(uint256 indexed id, address indexed newCrew);

    /// @notice Emitted when a departed crew's open claim is forfeited.
    /// @param id The claim identifier.
    event Forfeited(uint256 indexed id);

    /// @notice Thrown when the caller is not a current member crew.
    error NotMember();
    /// @notice Thrown when the caller already has an open claim.
    error AlreadyOpenClaim();
    /// @notice Thrown when the claim does not exist.
    error ClaimNotFound();
    /// @notice Thrown when the claim is not open.
    error NotOpen();
    /// @notice Thrown when the claim is already completed.
    error AlreadyCompleted();
    /// @notice Thrown when a crew tries to co-sign its own claim.
    error CannotCosignOwn();
    /// @notice Thrown when the deadline has not passed.
    error DeadlineNotPassed();
    /// @notice Thrown when the segment already has an open claim.
    error SegmentTaken();
    /// @notice Thrown when the crew has not left the roll.
    error StillMember();

    /// @notice Creates the shift book for a crew roll.
    /// @param crewRoll_ The crew roll contract address.
    constructor(address crewRoll_) {
        crewRoll = CrewRoll(crewRoll_);
    }

    /// @dev Restricts a function to current member crews.
    modifier onlyMember() {
        if (!crewRoll.isMember(msg.sender)) revert NotMember();
        _;
    }

    /// @notice Claim a numbered river segment for the winter maintenance season.
    /// @param segment The numbered river segment to claim.
    /// @param deadline The timestamp after which the claim may be taken over if still open.
    /// @return id The new claim identifier.
    function claim(uint256 segment, uint256 deadline) external onlyMember returns (uint256 id) {
        if (openClaimOf[msg.sender] != 0) revert AlreadyOpenClaim();
        for (uint256 i = 1; i <= claimCount; i++) {
            if (claims[i].open && claims[i].segment == segment) revert SegmentTaken();
        }
        claimCount++;
        id = claimCount;
        claims[id] = Claim({
            id: id,
            claimer: msg.sender,
            segment: segment,
            deadline: deadline,
            cosigner: address(0),
            completed: false,
            open: true
        });
        openClaimOf[msg.sender] = id;
        emit Claimed(id, msg.sender, segment, deadline);
    }

    /// @notice Co-sign completion of another crew's open claim.
    /// @param id The claim identifier to co-sign.
    function cosign(uint256 id) external onlyMember {
        Claim storage c = claims[id];
        if (c.id == 0) revert ClaimNotFound();
        if (!c.open) revert NotOpen();
        if (c.completed) revert AlreadyCompleted();
        if (c.claimer == msg.sender) revert CannotCosignOwn();
        c.cosigner = msg.sender;
        c.completed = true;
        c.open = false;
        openClaimOf[c.claimer] = 0;
        emit Completed(id, msg.sender);
    }

    /// @notice Take over an open claim whose deadline has passed.
    /// @param id The claim identifier to take over.
    /// @param newDeadline The new deadline for the taking-over crew.
    function takeover(uint256 id, uint256 newDeadline) external onlyMember {
        Claim storage c = claims[id];
        if (c.id == 0) revert ClaimNotFound();
        if (!c.open) revert NotOpen();
        if (block.timestamp <= c.deadline) revert DeadlineNotPassed();
        if (openClaimOf[msg.sender] != 0) revert AlreadyOpenClaim();
        address previousClaimer = c.claimer;
        openClaimOf[previousClaimer] = 0;
        c.claimer = msg.sender;
        c.deadline = newDeadline;
        c.cosigner = address(0);
        openClaimOf[msg.sender] = id;
        emit TakenOver(id, msg.sender);
    }

    /// @notice Forfeit an open claim belonging to a crew that has left the roll.
    /// @param crew The departed crew whose open claim should be forfeited.
    function forfeitOnLeave(address crew) external {
        if (crewRoll.isMember(crew)) revert StillMember();
        uint256 id = openClaimOf[crew];
        if (id != 0) {
            claims[id].open = false;
            openClaimOf[crew] = 0;
            emit Forfeited(id);
        }
    }
}
