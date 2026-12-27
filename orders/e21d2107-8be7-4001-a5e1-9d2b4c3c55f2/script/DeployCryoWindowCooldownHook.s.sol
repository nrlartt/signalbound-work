// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script} from "forge-std/Script.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {CryoWindowCooldownHook} from "../src/CryoWindowCooldownHook.sol";

contract DeployCryoWindowCooldownHook is Script {
    function run() external {
        address poolManager = vm.envAddress("POOL_MANAGER");
        address steward = vm.envAddress("STEWARD");
        uint256 minCooldownBlocks = vm.envUint("MIN_COOLDOWN_BLOCKS");

        vm.startBroadcast();
        new CryoWindowCooldownHook(IPoolManager(poolManager), steward, minCooldownBlocks);
        vm.stopBroadcast();
    }
}
