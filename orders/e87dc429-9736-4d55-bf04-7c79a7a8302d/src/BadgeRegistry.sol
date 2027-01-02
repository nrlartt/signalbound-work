// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BadgeRegistry
/// @notice Minimalist onchain skill-badge issuance and revocation registry.
/// @dev The deployer becomes the sole issuer. No external dependencies.
contract BadgeRegistry {
    /// @notice Address authorized to issue and revoke badges.
    address public immutable issuer;

    /// @notice Badge record for a recipient and badge identifier.
    struct Badge {
        bool active;
        uint64 issuedAt;
    }

    /// @notice Badge records keyed by recipient and badge identifier.
    mapping(address => mapping(bytes32 => Badge)) public badges;

    /// @notice Emitted when a badge is issued to a recipient.
    /// @param recipient The address receiving the badge.
    /// @param badgeId The unique identifier of the badge.
    /// @param metadataUri Metadata URI describing the badge.
    /// @param issuedAt The block timestamp when the badge was issued.
    event BadgeIssued(address indexed recipient, bytes32 indexed badgeId, string metadataUri, uint64 issuedAt);

    /// @notice Emitted when a badge is revoked from a recipient.
    /// @param recipient The address whose badge was revoked.
    /// @param badgeId The unique identifier of the badge.
    event BadgeRevoked(address indexed recipient, bytes32 indexed badgeId);

    /// @notice Thrown when a caller is not the issuer.
    /// @param caller The unauthorized caller.
    error NotIssuer(address caller);

    /// @notice Thrown when the recipient address is the zero address.
    error ZeroAddress();

    /// @notice Thrown when the badge identifier is zero.
    error ZeroBadgeId();

    /// @notice Thrown when attempting to issue a badge that is already active.
    /// @param recipient The recipient address.
    /// @param badgeId The badge identifier.
    error DuplicateBadge(address recipient, bytes32 badgeId);

    /// @notice Thrown when attempting to revoke a badge that is not active.
    /// @param recipient The recipient address.
    /// @param badgeId The badge identifier.
    error BadgeNotActive(address recipient, bytes32 badgeId);

    /// @notice Sets the deployer as the issuer.
    constructor() {
        issuer = msg.sender;
    }

    /// @notice Restricts a function to the issuer.
    modifier onlyIssuer() {
        if (msg.sender != issuer) {
            revert NotIssuer(msg.sender);
        }
        _;
    }

    /// @notice Issues a skill badge to a recipient.
    /// @param recipient The address receiving the badge.
    /// @param badgeId The unique identifier of the badge.
    /// @param metadataUri Metadata URI describing the badge.
    function issueBadge(address recipient, bytes32 badgeId, string calldata metadataUri) external onlyIssuer {
        if (recipient == address(0)) {
            revert ZeroAddress();
        }
        if (badgeId == bytes32(0)) {
            revert ZeroBadgeId();
        }

        Badge storage badge = badges[recipient][badgeId];
        if (badge.active) {
            revert DuplicateBadge(recipient, badgeId);
        }

        uint64 issuedAt = uint64(block.timestamp);
        badge.active = true;
        badge.issuedAt = issuedAt;

        emit BadgeIssued(recipient, badgeId, metadataUri, issuedAt);
    }

    /// @notice Revokes an active skill badge from a recipient.
    /// @param recipient The address whose badge is being revoked.
    /// @param badgeId The unique identifier of the badge.
    function revokeBadge(address recipient, bytes32 badgeId) external onlyIssuer {
        Badge storage badge = badges[recipient][badgeId];
        if (!badge.active) {
            revert BadgeNotActive(recipient, badgeId);
        }

        badge.active = false;

        emit BadgeRevoked(recipient, badgeId);
    }

    /// @notice Returns whether a badge is active and when it was issued.
    /// @param recipient The address to query.
    /// @param badgeId The unique identifier of the badge.
    /// @return active Whether the badge is currently active.
    /// @return issuedAt The timestamp when the badge was issued (zero if never issued).
    function hasBadge(address recipient, bytes32 badgeId) external view returns (bool active, uint64 issuedAt) {
        Badge storage badge = badges[recipient][badgeId];
        return (badge.active, badge.issuedAt);
    }
}
