// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/SluiceTideController.sol";

/// @notice Deploys SluiceTideController to Ethereum Sepolia (chainId 11155111).
/// @dev Run with: forge script script/DeploySluiceTideController.s.sol:DeploySluiceTideController --rpc-url <SEPOLIA_RPC_URL> --broadcast
contract DeploySluiceTideController is Script {
    /// @notice Deploys the controller with an initial salinity minimum of 300 tenths of Baume degrees.
    /// @return controller The deployed SluiceTideController instance.
    function run() external returns (SluiceTideController controller) {
        uint256 initialSalinityMinimumTenths = 300;
        vm.startBroadcast();
        controller = new SluiceTideController(initialSalinityMinimumTenths);
        vm.stopBroadcast();
    }
}
