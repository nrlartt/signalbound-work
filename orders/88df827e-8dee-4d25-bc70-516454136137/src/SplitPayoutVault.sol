// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract SplitPayoutVault is ReentrancyGuard {
    error MismatchedArrays();
    error ZeroAddress();
    error DuplicatePayee(address account);
    error InvalidTotalBps(uint256 total);
    error NothingDue();

    event PaymentReleased(address indexed account, uint256 amount);

    address[] public payees;
    mapping(address => uint256) public shares;
    mapping(address => uint256) public released;
    mapping(address => bool) private seen;
    uint256 public totalReceived;

    constructor(address[] memory _payees, uint256[] memory _shares) {
        if (_payees.length != _shares.length) revert MismatchedArrays();
        uint256 total;
        for (uint256 i = 0; i < _payees.length; i++) {
            address p = _payees[i];
            if (p == address(0)) revert ZeroAddress();
            if (seen[p]) revert DuplicatePayee(p);
            seen[p] = true;
            shares[p] = _shares[i];
            payees.push(p);
            total += _shares[i];
        }
        if (total != 10000) revert InvalidTotalBps(total);
    }

    receive() external payable {
        totalReceived += msg.value;
    }

    function releasable(address account) public view returns (uint256) {
        uint256 totalOwed = (totalReceived * shares[account]) / 10000;
        return totalOwed - released[account];
    }

    function release(address payable account) external nonReentrant {
        uint256 amount = releasable(account);
        if (amount == 0) revert NothingDue();
        released[account] += amount;
        (bool ok, ) = account.call{value: amount}(new bytes(0));
        require(ok, "transfer failed");
        emit PaymentReleased(account, amount);
    }
}
