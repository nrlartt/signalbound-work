// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title PressRoles
/// @notice Role registry for the Cindervale Print Cooperative. Holds no ETH and no tokens.
contract PressRoles {
    /// @notice Caller is not the administrator.
    error NotAdmin();
    /// @notice The role is not one of EDITOR, PRINTER or COURIER.
    error UnknownRole();
    /// @notice Expiry is neither 0 nor strictly in the future.
    error BadExpiry();
    /// @notice The subject already holds the role and it has not expired.
    error AlreadyGranted();
    /// @notice The subject does not currently have the role granted.
    error NotGranted();

    /// @notice Emitted when a role is granted.
    event Granted(address indexed subject, bytes32 indexed role, uint64 expiresAt);
    /// @notice Emitted when the administrator revokes a role.
    event Revoked(address indexed subject, bytes32 indexed role);
    /// @notice Emitted when a subject drops its own role.
    event Renounced(address indexed subject, bytes32 indexed role);

    /// @notice Role for editors.
    bytes32 public constant EDITOR = keccak256("EDITOR");
    /// @notice Role for printers.
    bytes32 public constant PRINTER = keccak256("PRINTER");
    /// @notice Role for couriers.
    bytes32 public constant COURIER = keccak256("COURIER");

    /// @notice The administrator, fixed at deployment.
    address public immutable ADMIN;

    mapping(address => mapping(bytes32 => bool)) private _granted;
    mapping(address => mapping(bytes32 => uint64)) private _expiry;
    mapping(bytes32 => uint256) private _holders;

    /// @notice Sets the deployer as the permanent administrator.
    constructor() {
        ADMIN = msg.sender;
    }

    /// @notice Grant a role to a subject, optionally with an expiry.
    /// @param subject The account receiving the role.
    /// @param role One of EDITOR, PRINTER, COURIER.
    /// @param expiresAt Unix time the role ends, or 0 for no expiry. Must be strictly after the current block time.
    function grant(address subject, bytes32 role, uint64 expiresAt) external {
        if (msg.sender != ADMIN) revert NotAdmin();
        if (role != EDITOR && role != PRINTER && role != COURIER) revert UnknownRole();
        // Non-zero expiry must be strictly in the future: expiresAt <= now (including == now) is rejected.
        if (expiresAt != 0 && uint256(expiresAt) <= block.timestamp) revert BadExpiry();

        if (_granted[subject][role]) {
            if (_isActive(subject, role)) revert AlreadyGranted();
            // Granted but expired: renew in place, the holder count is unchanged.
        } else {
            _granted[subject][role] = true;
            _holders[role] += 1;
        }
        _expiry[subject][role] = expiresAt;
        emit Granted(subject, role, expiresAt);
    }

    /// @notice Revoke a role from a subject (admin only).
    /// @param subject The account losing the role.
    /// @param role The role to revoke.
    function revoke(address subject, bytes32 role) external {
        if (msg.sender != ADMIN) revert NotAdmin();
        if (!_granted[subject][role]) revert NotGranted();
        _clear(subject, role);
        emit Revoked(subject, role);
    }

    /// @notice Drop the caller's own role.
    /// @param role The role to renounce.
    function renounce(bytes32 role) external {
        if (!_granted[msg.sender][role]) revert NotGranted();
        _clear(msg.sender, role);
        emit Renounced(msg.sender, role);
    }

    /// @notice True only while the role is granted and unexpired.
    /// @param subject The account to check.
    /// @param role The role to check.
    /// @return True if the subject currently holds the role.
    function hasRole(address subject, bytes32 role) external view returns (bool) {
        return _isActive(subject, role);
    }

    /// @notice Stored expiry of a grant; 0 means no expiry (or never granted).
    /// @param subject The account to check.
    /// @param role The role to check.
    /// @return The expiry timestamp, or 0.
    function expiryOf(address subject, bytes32 role) external view returns (uint64) {
        return _expiry[subject][role];
    }

    /// @notice Count of subjects currently granted the role (expired grants count until revoked or renounced).
    /// @param role The role to count.
    /// @return The number of granted subjects.
    function holders(bytes32 role) external view returns (uint256) {
        return _holders[role];
    }

    function _isActive(address subject, bytes32 role) private view returns (bool) {
        if (!_granted[subject][role]) return false;
        uint64 exp = _expiry[subject][role];
        return exp == 0 || block.timestamp < uint256(exp);
    }

    function _clear(address subject, bytes32 role) private {
        _granted[subject][role] = false;
        delete _expiry[subject][role];
        _holders[role] -= 1;
    }
}
