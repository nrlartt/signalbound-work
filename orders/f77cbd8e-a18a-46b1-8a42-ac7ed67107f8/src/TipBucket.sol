// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title TipBucket
/// @notice Converts a trusted rain gauge's wrapping counter into rainfall totals.
/// @dev Historical totals remain readable during outages. Consumers requiring
/// current observations must call requireLive() before using those totals.
contract TipBucket {
    error NotLogger();
    error Implausible(uint16 previous, uint16 counter);
    error GaugeSilent(uint64 age);

    event BaselineSet(uint16 counter, uint64 at);
    event ObservationRecorded(
        uint32 indexed day,
        uint16 counter,
        uint16 tips,
        uint64 at
    );

    uint16 public constant MAX_TIPS_PER_PUSH = 2000;
    uint256 public constant TENTHS_MM_PER_TIP = 2;

    /// @notice The sole account authorized to report gauge observations.
    address public immutable logger;

    /// @notice Maximum accepted observation age in seconds, inclusive.
    uint32 public immutable staleAfter;

    bool private _initialized;
    uint16 private _counter;
    uint64 private _at;
    uint256 private _totalTenthsMm;
    mapping(uint32 => uint256) private _dailyTenthsMm;

    /// @param logger_ Trusted gauge logger. A zero address permanently disables reporting.
    /// @param staleAfter_ Maximum live age in seconds. Zero requires a same-timestamp push.
    constructor(address logger_, uint32 staleAfter_) {
        logger = logger_;
        staleAfter = staleAfter_;
    }

    /// @notice Records the gauge counter at the current block timestamp.
    /// @dev The first observation establishes a baseline without crediting rainfall.
    /// Subsequent observations credit the entire delta to the UTC day of receipt.
    /// @param counter Current unsigned 16-bit hardware counter.
    function push(uint16 counter) external {
        if (msg.sender != logger) revert NotLogger();

        uint64 at = uint64(block.timestamp);
        if (!_initialized) {
            _initialized = true;
            _counter = counter;
            _at = at;
            emit BaselineSet(counter, at);
            return;
        }

        uint16 previous = _counter;
        uint16 tips;
        // The hardware counter wraps modulo 2^16. Only this subtraction
        // deliberately wraps. Rainfall accumulation uses checked arithmetic.
        unchecked {
            tips = counter - previous;
        }

        if (tips > MAX_TIPS_PER_PUSH) {
            revert Implausible(previous, counter);
        }

        uint32 day = uint32(block.timestamp / 86400);
        uint256 rainfall = uint256(tips) * TENTHS_MM_PER_TIP;
        _totalTenthsMm += rainfall;
        _dailyTenthsMm[day] += rainfall;
        _counter = counter;
        _at = at;

        emit ObservationRecorded(day, counter, tips, at);
    }

    /// @notice Returns accumulated rainfall in tenths of a millimetre.
    /// @dev Returns zero before initialization. Does not imply freshness.
    function totalTenthsMm() external view returns (uint256) {
        return _totalTenthsMm;
    }

    /// @notice Returns rainfall credited to a UTC day in tenths of a millimetre.
    /// @param day Unix timestamp divided by 86400, rounded down.
    function dayTenthsMm(uint32 day) external view returns (uint256) {
        return _dailyTenthsMm[day];
    }

    /// @notice Returns the last accepted counter and its block timestamp.
    /// @dev Returns (0, 0) before the first push. Use status() to check liveness.
    function lastPush() external view returns (uint16 counter, uint64 at) {
        return (_counter, _at);
    }

    /// @notice Reports whether the gauge has a sufficiently recent observation.
    /// @dev Before initialization, returns (false, 0) because no observation age exists.
    /// @return live True only after a push whose age is at most staleAfter.
    /// @return age Seconds since the most recent accepted push, or zero if unset.
    function status() public view returns (bool live, uint64 age) {
        if (!_initialized) return (false, 0);

        age = uint64(block.timestamp - uint256(_at));
        live = age <= staleAfter;
    }

    /// @notice Reverts if the gauge is unset or its last accepted push is stale.
    /// @dev Call in the same transaction as any freshness-sensitive computation.
    function requireLive() external view {
        (bool live, uint64 age) = status();
        if (!live) revert GaugeSilent(age);
    }
}