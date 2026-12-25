// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Script.sol";
import {ChainBeasts} from "../src/ChainBeasts.sol";

/// @title DeployChainBeasts
/// @notice Deploys ChainBeasts to the network selected with --rpc-url.
/// @dev Reads the deployer key from the PRIVATE_KEY environment variable; no secrets are stored in source.
contract DeployChainBeasts is Script {
    function run() external returns (ChainBeasts chainBeasts) {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);
        chainBeasts = new ChainBeasts();
        vm.stopBroadcast();
    }
}
