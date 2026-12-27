// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script} from "forge-std/Script.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {SalternEpochLimitHook} from "../src/SalternEpochLimitHook.sol";

contract DeploySalternEpochLimitHook is Script {
    function run() external {
        vm.startBroadcast();
        new SalternEpochLimitHook(IPoolManager(0xE03A1074c86CFeDd5C142C4F04F1a1536e203543), 10, 2);
        vm.stopBroadcast();
    }
}
