// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/OasisCisternGate.sol";

contract DeployOasisCisternGate is Script {
    function run() external {
        vm.startBroadcast();
        new OasisCisternGate(1000);
        vm.stopBroadcast();
    }
}
