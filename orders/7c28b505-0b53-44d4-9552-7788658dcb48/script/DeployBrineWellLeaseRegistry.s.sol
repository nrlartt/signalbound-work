// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/BrineWellLeaseRegistry.sol";

contract DeployBrineWellLeaseRegistry is Script {
    function run() external returns (BrineWellLeaseRegistry registry) {
        vm.startBroadcast();
        registry = new BrineWellLeaseRegistry();
        vm.stopBroadcast();
    }
}
