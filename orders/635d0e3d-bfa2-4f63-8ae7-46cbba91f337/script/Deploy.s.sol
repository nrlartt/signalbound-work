// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/HullCatalogue.sol";

contract Deploy is Script {
    function run() public {
        vm.startBroadcast();
        new HullCatalogue();
        vm.stopBroadcast();
    }
}