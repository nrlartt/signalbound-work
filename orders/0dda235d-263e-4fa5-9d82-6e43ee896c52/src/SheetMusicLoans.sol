// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SheetMusicLoans {
    error BadTitle();
    error OutOfCopies();
    error TooMany();
    error NotHolding();

    uint16 public titles;
    uint16 public copiesEach;

    mapping(uint16 => uint16) public available;
    mapping(address => mapping(uint16 => uint16)) public heldBy;
    mapping(address => uint16) public totalHeld;
    uint256 public outstanding;

    constructor(uint16 _titles, uint16 _copiesEach) {
        titles = _titles;
        copiesEach = _copiesEach;
        for (uint16 i = 1; i <= titles; i++) {
            available[i] = copiesEach;
        }
    }

    function lend(uint16 title) public {
        if (title == 0 || title > titles) {
            revert BadTitle();
        }
        if (available[title] == 0) {
            revert OutOfCopies();
        }
        if (totalHeld[msg.sender] >= 4) {
            revert TooMany();
        }
        available[title] -= 1;
        heldBy[msg.sender][title] += 1;
        totalHeld[msg.sender] += 1;
        outstanding += 1;
    }

    function return_(uint16 title) public {
        if (title == 0 || title > titles) {
            revert BadTitle();
        }
        if (heldBy[msg.sender][title] == 0) {
            revert NotHolding();
        }
        available[title] += 1;
        heldBy[msg.sender][title] -= 1;
        totalHeld[msg.sender] -= 1;
        outstanding -= 1;
    }
}