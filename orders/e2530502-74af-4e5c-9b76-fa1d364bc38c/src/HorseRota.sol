// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract HorseRota {
    uint8 constant MAX_HORSE = 24;

    address public operator;
    uint8 private lastIssuedHorse;
    mapping(uint8 => bool) private horseInService;
    mapping(uint8 => uint256) private horseTurnCount;
    uint256 private totalIssued;

    error NotOperator();
    error BadHorse();
    error NoneInService();

    event Issued(uint8 indexed horse, uint256 turn);
    event ServiceChanged(uint8 indexed horse, bool inService);

    constructor() {
        operator = msg.sender;
        for (uint8 i = 1; i <= MAX_HORSE; i++) {
            horseInService[i] = true;
        }
    }

    function nextHorse() external returns (uint8) {
        if (msg.sender != operator) {
            revert NotOperator();
        }

        uint256 inServiceCount = 0;
        for (uint8 h = 1; h <= MAX_HORSE; h++) {
            if (horseInService[h]) {
                inServiceCount++;
            }
        }
        if (inServiceCount == 0) {
            revert NoneInService();
        }

        uint8 start = lastIssuedHorse;
        for (uint8 i = 0; i < MAX_HORSE; i++) {
            uint8 candidate = (start + i) % MAX_HORSE + 1;
            if (horseInService[candidate]) {
                lastIssuedHorse = candidate;
                horseTurnCount[candidate]++;
                totalIssued++;
                emit Issued(candidate, totalIssued);
                return candidate;
            }
        }

        revert NoneInService();
    }

    function setService(uint8 horse, bool inService_) external {
        if (msg.sender != operator) {
            revert NotOperator();
        }
        if (horse < 1 || horse > MAX_HORSE) {
            revert BadHorse();
        }
        if (horseInService[horse] == inService_) {
            return;
        }
        horseInService[horse] = inService_;
        emit ServiceChanged(horse, inService_);
    }

    function lastIssued() external view returns (uint8) {
        return lastIssuedHorse;
    }

    function inService(uint8 horse) external view returns (bool) {
        return horseInService[horse];
    }

    function inServiceCount() external view returns (uint256) {
        uint256 count = 0;
        for (uint8 h = 1; h <= MAX_HORSE; h++) {
            if (horseInService[h]) {
                count++;
            }
        }
        return count;
    }

    function issuedCount(uint8 horse) external view returns (uint256) {
        return horseTurnCount[horse];
    }
}
