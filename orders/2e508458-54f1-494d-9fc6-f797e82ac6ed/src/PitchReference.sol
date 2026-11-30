// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title PitchReference
 * @dev The choir's tuning reference: A4 frequency in millihertz (440000 = 440 Hz).
 *
 * Trust boundary:
 * - Only the director may propose a new value (propose).
 * - Anyone may confirm a pending value once readyAt has passed (confirm).
 * - Any address that registered earlier may object while a proposal is pending; three distinct objections cancel it.
 * - current() returns the live value and when it was set; readers must treat
 *   values older than their own freshness window as stale and refuse them.
 * - Round and scale explicitly: all values are integers in millihertz.
 */
contract PitchReference {
    uint32 public constant MIN_MILLIHZ = 415000;
    uint32 public constant MAX_MILLIHZ = 466000;

    address public immutable director;
    uint32 public immutable delaySeconds;

    uint32 public currentValue;
    uint32 public currentSetAt;

    uint32 public pendingValue;
    uint32 public pendingReadyAt;
    bool public pendingExists;

    mapping(address => bool) public registered;
    mapping(address => bool) public objected;
    uint256 public objectionCount;

    error NotDirector();
    error NotRegistered();
    error OutOfBand(uint32 min, uint32 max, uint32 given);
    error NotReady(uint256 readyAt);
    error NothingPending();

    event Proposed(uint32 indexed milliHz, uint256 indexed readyAt);
    event Confirmed(uint32 indexed milliHz, uint256 indexed setAt);
    event Cancelled(uint256 indexed objections);
    event Registered(address indexed who);

    constructor(address _director, uint32 _delaySeconds, uint32 _initialMilliHz) {
        if (_initialMilliHz < MIN_MILLIHZ || _initialMilliHz > MAX_MILLIHZ) {
            revert OutOfBand(MIN_MILLIHZ, MAX_MILLIHZ, _initialMilliHz);
        }
        director = _director;
        delaySeconds = _delaySeconds;
        currentValue = _initialMilliHz;
        currentSetAt = uint32(block.timestamp);
        registered[_director] = true;
        _registeredAddresses.push(_director);
    }

    /**
     * @notice Register an address so it may object to pending proposals.
     * @param who The address to register.
     */
    function register(address who) external {
        if (registered[who]) return;
        registered[who] = true;
        _registeredAddresses.push(who);
        emit Registered(who);
    }

    /**
     * @notice Propose a new A4 frequency in millihertz. Director only.
     * @dev Replaces any pending proposal and records readyAt = block.timestamp + delaySeconds.
     * @param milliHz The proposed frequency in millihertz.
     */
    function propose(uint32 milliHz) external {
        if (msg.sender != director) revert NotDirector();
        if (milliHz < MIN_MILLIHZ || milliHz > MAX_MILLIHZ) {
            revert OutOfBand(MIN_MILLIHZ, MAX_MILLIHZ, milliHz);
        }
        pendingValue = milliHz;
        pendingReadyAt = uint32(block.timestamp + delaySeconds);
        pendingExists = true;
        objectionCount = 0;
        _clearObjections();
        emit Proposed(milliHz, pendingReadyAt);
    }

    /**
     * @notice Confirm the pending value, applying it as the live reference.
     * @dev Anyone may call this after readyAt. Reverts if nothing is pending.
     */
    function confirm() external {
        if (!pendingExists) revert NothingPending();
        if (uint256(block.timestamp) < pendingReadyAt) revert NotReady(pendingReadyAt);
        currentValue = pendingValue;
        currentSetAt = uint32(block.timestamp);
        uint32 confirmed = pendingValue;
        uint256 setAt = currentSetAt;
        pendingValue = 0;
        pendingReadyAt = 0;
        pendingExists = false;
        objectionCount = 0;
        _clearObjections();
        emit Confirmed(confirmed, setAt);
    }

    /**
     * @notice Object to the pending proposal. Registered addresses only, once each.
     * @dev Three distinct objections cancel the proposal.
     */
    function object() external {
        if (!pendingExists) revert NothingPending();
        if (!registered[msg.sender]) revert NotRegistered();
        if (objected[msg.sender]) return;
        objected[msg.sender] = true;
        objectionCount++;
        if (objectionCount >= 3) {
            uint256 objections = objectionCount;
            pendingValue = 0;
            pendingReadyAt = 0;
            pendingExists = false;
            objectionCount = 0;
            _clearObjections();
            emit Cancelled(objections);
        }
    }

    /**
     * @notice Returns the live value and when it was set.
     * @return value The live A4 frequency in millihertz.
     * @return setAt The block timestamp when the live value was set.
     */
    function current() external view returns (uint32 value, uint32 setAt) {
        return (currentValue, currentSetAt);
    }

    /**
     * @notice Returns the pending proposal, if any.
     * @return value The proposed frequency in millihertz, or 0 if none.
     * @return readyAt The timestamp after which it may be confirmed, or 0 if none.
     */
    function pending() external view returns (uint32 value, uint32 readyAt) {
        return (pendingValue, pendingReadyAt);
    }

    /**
     * @dev Clears all objection flags by iterating registered addresses.
     * Solidity 0.8.24 does not allow `delete` on a mapping, so we track
     * registered addresses in an array and reset only those entries.
     */
    function _clearObjections() internal {
        for (uint256 i = 0; i < _registeredAddresses.length; i++) {
            objected[_registeredAddresses[i]] = false;
        }
    }

    address[] private _registeredAddresses;
}