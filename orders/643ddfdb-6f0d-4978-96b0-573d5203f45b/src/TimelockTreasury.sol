// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract TimelockTreasury is ReentrancyGuard {
    address public admin;
    uint256 public minDelaySeconds;

    struct Operation {
        address to;
        uint256 amount;
        uint256 eta;
        bool executed;
        bool cancelled;
    }

    mapping(bytes32 => Operation) public operations;

    event Deposited(address indexed from, uint256 amount);
    event TransferQueued(bytes32 indexed opId, address indexed to, uint256 amount, uint256 eta);
    event TransferExecuted(bytes32 indexed opId, address indexed to, uint256 amount);
    event TransferCancelled(bytes32 indexed opId);

    error NotAdmin();
    error ZeroAddress();
    error InvalidDelay();
    error OperationNotFound();
    error AlreadyExecuted();
    error AlreadyCancelled();
    error TooEarly();
    error InsufficientBalance();

    constructor(address admin_, uint256 minDelaySeconds_) {
        if (admin_ == address(0)) revert ZeroAddress();
        if (minDelaySeconds_ < 3600 || minDelaySeconds_ > 604800) revert InvalidDelay();
        admin = admin_;
        minDelaySeconds = minDelaySeconds_;
    }

    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    function queueTransfer(address to, uint256 amount) external onlyAdmin returns (bytes32 opId) {
        if (to == address(0)) revert ZeroAddress();
        opId = keccak256(abi.encode(to, amount, block.timestamp, msg.sender));
        uint256 eta = block.timestamp + minDelaySeconds;
        operations[opId] = Operation({to: to, amount: amount, eta: eta, executed: false, cancelled: false});
        emit TransferQueued(opId, to, amount, eta);
    }

    function executeTransfer(bytes32 opId) external nonReentrant {
        Operation storage op = operations[opId];
        if (op.to == address(0)) revert OperationNotFound();
        if (op.executed) revert AlreadyExecuted();
        if (op.cancelled) revert AlreadyCancelled();
        if (block.timestamp < op.eta) revert TooEarly();
        if (address(this).balance < op.amount) revert InsufficientBalance();
        op.executed = true;
        (bool ok, ) = payable(op.to).call{value: op.amount}(new bytes(0));
        require(ok, "transfer failed");
        emit TransferExecuted(opId, op.to, op.amount);
    }

    function cancelTransfer(bytes32 opId) external onlyAdmin {
        Operation storage op = operations[opId];
        if (op.to == address(0)) revert OperationNotFound();
        if (op.executed) revert AlreadyExecuted();
        if (op.cancelled) revert AlreadyCancelled();
        op.cancelled = true;
        emit TransferCancelled(opId);
    }
}
