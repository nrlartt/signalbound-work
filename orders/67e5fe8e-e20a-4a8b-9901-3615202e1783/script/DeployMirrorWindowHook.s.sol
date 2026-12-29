// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script} from "forge-std/Script.sol";
import {MirrorWindowHook} from "../src/MirrorWindowHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";

contract DeployMirrorWindowHook is Script {
    function run() external {
        address poolManager = vm.envAddress("POOL_MANAGER");
        vm.startBroadcast();
        new MirrorWindowHook(IPoolManager(poolManager));
        vm.stopBroadcast();
    }
}
