pragma solidity ^0.8.24;

import "./BrineTank.sol";

// Minimal interface for the fuzz test to deploy BrineTank
contract BriefFuzz {
  address public tank;

  constructor() {
    tank = address(new BrineTank(1000, 200));
  }
}
