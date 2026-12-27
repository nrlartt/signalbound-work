// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Script.sol";
import "../src/SiphonFloodGate.sol";

contract DeploySiphonFloodGate is Script {
    function run() external {
        address[3] memory operators = [
            makeAddr("lower"),
            makeAddr("river"),
            makeAddr("siphon")
        ];
        vm.startBroadcast();
        new SiphonFloodGate(operators);
        vm.stopBroadcast();
    }
}
