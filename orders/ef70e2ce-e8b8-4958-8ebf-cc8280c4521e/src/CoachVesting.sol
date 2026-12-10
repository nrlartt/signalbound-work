// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title CoachVesting
/// @notice Records cliff-based, linearly vesting lesson-point grants for coaches.
/// @dev Points are internal accounting units. This contract transfers no ETH or tokens.
contract CoachVesting {
    /// @notice The caller is not the contract administrator.
    error NotAdmin();
    /// @notice The coach already has a grant.
    error HasGrant();
    /// @notice The grant parameters are invalid.
    error BadGrant();
    /// @notice No newly vested points are available to claim.
    error NothingToClaim();
    /// @notice The coach's grant has already been revoked.
    error Revoked();

    /// @notice Emitted when a coach receives a grant.
    /// @param coach The coach receiving the grant.
    /// @param total The grant's total lesson points.
    event Granted(address indexed coach, uint128 total);
    /// @notice Emitted when a coach claims newly vested points.
    /// @param coach The coach claiming points.
    /// @param amount The amount claimed in this call.
    event Claimed(address indexed coach, uint128 amount);
    /// @notice Emitted when an admin freezes a grant's vesting.
    /// @param coach The coach whose grant was revoked.
    /// @param vestedAmount The vested amount frozen by revocation.
    event RevokedAt(address indexed coach, uint128 vestedAmount);

    /// @notice The administrator that deployed this contract.
    address public immutable admin;

    struct Grant {
        uint128 total;
        uint40 start;
        uint32 cliff;
        uint32 duration;
        uint128 claimed;
        bool revoked;
        uint128 frozenVested;
    }

    mapping(address => Grant) private _grants;

    /// @notice Sets the deployer as administrator.
    constructor() {
        admin = msg.sender;
    }

    /// @notice Creates one vesting grant for a coach.
    /// @param coach The coach receiving the grant.
    /// @param total The total lesson points in the grant.
    /// @param start The grant's start timestamp.
    /// @param cliff The cliff duration in seconds.
    /// @param duration The full vesting duration in seconds.
    function grant(address coach, uint128 total, uint40 start, uint32 cliff, uint32 duration) external {
        if (msg.sender != admin) revert NotAdmin();
        if (_grants[coach].total != 0) revert HasGrant();
        if (coach == address(0) || total == 0 || duration == 0 || cliff > duration) revert BadGrant();

        _grants[coach] = Grant({
            total: total,
            start: start,
            cliff: cliff,
            duration: duration,
            claimed: 0,
            revoked: false,
            frozenVested: 0
        });
        emit Granted(coach, total);
    }

    /// @notice Returns the grant details for a coach.
    /// @param coach The coach to look up.
    /// @return total The total lesson points granted.
    /// @return start The grant's start timestamp.
    /// @return cliff The cliff duration in seconds.
    /// @return duration The full vesting duration in seconds.
    /// @return claimed The cumulative points claimed.
    /// @return revoked Whether vesting has been frozen by revocation.
    function grantOf(address coach)
        external
        view
        returns (uint128 total, uint40 start, uint32 cliff, uint32 duration, uint128 claimed, bool revoked)
    {
        Grant storage item = _grants[coach];
        return (item.total, item.start, item.cliff, item.duration, item.claimed, item.revoked);
    }

    /// @notice Returns the currently vested points for a coach.
    /// @param coach The coach to query.
    /// @return amount The vested grant amount, or its frozen amount after revocation.
    function vested(address coach) public view returns (uint128 amount) {
        Grant storage item = _grants[coach];
        if (item.total == 0) return 0;
        if (item.revoked) return item.frozenVested;

        uint256 startTime = uint256(item.start);
        uint256 cliffEnd = startTime + uint256(item.cliff);
        uint256 vestingEnd = startTime + uint256(item.duration);
        uint256 currentTime = block.timestamp;

        if (currentTime < cliffEnd) return 0;
        if (currentTime >= vestingEnd) return item.total;

        // In this branch currentTime is before vestingEnd, so elapsed is less
        // than duration. Widening before multiplication keeps the calculation safe.
        uint256 elapsed = currentTime - startTime;
        return uint128((uint256(item.total) * elapsed) / uint256(item.duration));
    }

    /// @notice Returns vested points that have not yet been claimed.
    /// @param coach The coach to query.
    /// @return amount The currently claimable points.
    function claimable(address coach) public view returns (uint128 amount) {
        Grant storage item = _grants[coach];
        uint128 vestedAmount = vested(coach);
        if (vestedAmount <= item.claimed) return 0;
        return vestedAmount - item.claimed;
    }

    /// @notice Credits newly vested points to the caller's claimed balance.
    /// @dev This updates internal points accounting and transfers no assets.
    function claim() external {
        uint128 amount = claimable(msg.sender);
        if (amount == 0) revert NothingToClaim();
        _grants[msg.sender].claimed += amount;
        emit Claimed(msg.sender, amount);
    }

    /// @notice Freezes a coach's grant at the amount vested at the time of revocation.
    /// @param coach The coach whose grant is to be revoked.
    function revoke(address coach) external {
        if (msg.sender != admin) revert NotAdmin();
        Grant storage item = _grants[coach];
        if (item.revoked) revert Revoked();

        uint128 vestedAmount = vested(coach);
        item.revoked = true;
        item.frozenVested = vestedAmount;
        emit RevokedAt(coach, vestedAmount);
    }
}
