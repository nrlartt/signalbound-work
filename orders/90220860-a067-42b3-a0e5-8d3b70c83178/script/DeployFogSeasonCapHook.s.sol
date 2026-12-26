// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script} from "forge-std/Script.sol";
import {FogSeasonCapHook} from "../src/FogSeasonCapHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";

contract DeployFogSeasonCapHook is Script {
    function run() external {
        address poolManager = vm.envAddress("POOL_MANAGER");
        address steward = vm.envAddress("STEWARD");
        vm.startBroadcast();
        new FogSeasonCapHook(IPoolManager(poolManager), steward);
        vm.stopBroadcast();
    }
}
