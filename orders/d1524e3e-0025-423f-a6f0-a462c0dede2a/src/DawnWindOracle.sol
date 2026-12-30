// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract DawnWindOracle {
    address public admin;
    uint256 public constant MAX_OBSERVERS = 6;
    uint256 public constant SUBMIT_COOLDOWN = 5 minutes;
    uint256 public constant FRESHNESS = 15 minutes;

    mapping(address => bool) public isObserver;
    address[] public observers;

    struct Submission {
        uint256 speed;
        uint256 timestamp;
    }
    mapping(bytes32 => mapping(address => Submission)) public submissions;

    error NotAdmin();
    error ObserverLimit();
    error AlreadyObserver();
    error NotObserver();
    error Cooldown();
    error InsufficientReadings();

    event ObserverRegistered(address indexed observer);
    event ObserverRemoved(address indexed observer);
    event WindSubmitted(bytes32 indexed field, address indexed observer, uint256 speed, uint256 timestamp);

    constructor(address admin_) {
        admin = admin_;
    }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    function registerObserver(address observer) external onlyAdmin {
        if (isObserver[observer]) revert AlreadyObserver();
        if (observers.length >= MAX_OBSERVERS) revert ObserverLimit();
        isObserver[observer] = true;
        observers.push(observer);
        emit ObserverRegistered(observer);
    }

    function removeObserver(address observer) external onlyAdmin {
        if (!isObserver[observer]) revert NotObserver();
        isObserver[observer] = false;
        for (uint256 i = 0; i < observers.length; i++) {
            if (observers[i] == observer) {
                observers[i] = observers[observers.length - 1];
                observers.pop();
                break;
            }
        }
        emit ObserverRemoved(observer);
    }

    function submit(bytes32 field, uint256 speed) external {
        if (!isObserver[msg.sender]) revert NotObserver();
        Submission storage s = submissions[field][msg.sender];
        if (s.timestamp != 0 && block.timestamp < s.timestamp + SUBMIT_COOLDOWN) revert Cooldown();
        s.speed = speed;
        s.timestamp = block.timestamp;
        emit WindSubmitted(field, msg.sender, speed, block.timestamp);
    }

    function reading(bytes32 field) external view returns (uint256 maxSpeed, uint256 count) {
        uint256 now_ = block.timestamp;
        uint256 best = 0;
        uint256 c = 0;
        for (uint256 i = 0; i < observers.length; i++) {
            address o = observers[i];
            if (!isObserver[o]) continue;
            Submission storage s = submissions[field][o];
            if (s.timestamp == 0) continue;
            if (now_ - s.timestamp > FRESHNESS) continue;
            c++;
            if (s.speed > best) best = s.speed;
        }
        if (c < 2) revert InsufficientReadings();
        return (best, c);
    }

    function observerCount() external view returns (uint256) {
        return observers.length;
    }
}
