// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CrewRoll - membership roll for dredging crews
/// @notice Keeps a capped membership list where joining requires sponsorship from two existing crews.
contract CrewRoll {
    /// @notice Maximum number of member crews.
    uint256 public constant CAP = 64;

    /// @notice The three crews named at deployment.
    address[3] public seeded;

    /// @notice Whether an address is a current member crew.
    mapping(address => bool) public isMember;

    /// @notice Current number of member crews.
    uint256 public memberCount;

    /// @notice Emitted when a crew joins the roll.
    /// @param crew The crew that joined.
    event MemberJoined(address indexed crew);

    /// @notice Emitted when a crew leaves the roll.
    /// @param crew The crew that left.
    event MemberLeft(address indexed crew);

    /// @notice Thrown when the roll is already at capacity.
    error CapReached();
    /// @notice Thrown when the caller is not a member.
    error NotMember();
    /// @notice Thrown when the caller is already a member.
    error AlreadyMember();
    /// @notice Thrown when a sponsor is not a current member.
    error InvalidSponsor();
    /// @notice Thrown when the same sponsor is provided twice.
    error SameSponsor();
    /// @notice Thrown when a zero address is provided.
    error ZeroAddress();

    /// @notice Seeds the roll with the first three named crews.
    /// @param initialMembers The three initial member crew addresses.
    constructor(address[3] memory initialMembers) {
        for (uint256 i = 0; i < 3; i++) {
            address m = initialMembers[i];
            if (m == address(0)) revert ZeroAddress();
            isMember[m] = true;
            memberCount++;
            seeded[i] = m;
            emit MemberJoined(m);
        }
    }

    /// @notice Join the roll with sponsorship from two existing member crews.
    /// @param sponsor1 The first sponsoring member crew.
    /// @param sponsor2 The second sponsoring member crew.
    function join(address sponsor1, address sponsor2) external {
        if (isMember[msg.sender]) revert AlreadyMember();
        if (memberCount >= CAP) revert CapReached();
        if (!isMember[sponsor1] || !isMember[sponsor2]) revert InvalidSponsor();
        if (sponsor1 == sponsor2) revert SameSponsor();
        isMember[msg.sender] = true;
        memberCount++;
        emit MemberJoined(msg.sender);
    }

    /// @notice Leave the roll voluntarily.
    function leave() external {
        if (!isMember[msg.sender]) revert NotMember();
        isMember[msg.sender] = false;
        memberCount--;
        emit MemberLeft(msg.sender);
    }
}
