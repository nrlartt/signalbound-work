// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script} from "forge-std/Script.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {SpillwayLoopGuardHook} from "../src/SpillwayLoopGuardHook.sol";

contract DeployScript is Script {
    address constant SEPOLIA_POOL_MANAGER = 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543;
    address constant CREATE2_DEPLOYER = 0x4e59b44847b379578588920cA78FbF26c0B4956C;

    function mineSalt(
        address deployer,
        uint160 flags,
        bytes memory creationCode,
        bytes memory constructorArgs
    ) public pure returns (bytes32 salt, address hookAddress) {
        uint160 mask = uint160(Hooks.ALL_HOOK_MASK);
        bytes32 initCodeHash = keccak256(abi.encodePacked(creationCode, constructorArgs));
        for (uint256 i = 0; i < 500000; i++) {
            salt = bytes32(i);
            hookAddress = address(
                uint160(uint256(keccak256(abi.encodePacked(bytes1(0xff), deployer, salt, initCodeHash))))
            );
            if ((uint160(hookAddress) & mask) == flags) {
                return (salt, hookAddress);
            }
        }
        revert("salt not found");
    }

    function run() external returns (SpillwayLoopGuardHook hook) {
        uint160 flags = uint160(Hooks.BEFORE_SWAP_FLAG);
        bytes memory creationCode = type(SpillwayLoopGuardHook).creationCode;
        bytes memory constructorArgs = abi.encode(IPoolManager(SEPOLIA_POOL_MANAGER));

        (bytes32 salt, address expectedAddress) = mineSalt(CREATE2_DEPLOYER, flags, creationCode, constructorArgs);

        vm.startBroadcast();
        hook = new SpillwayLoopGuardHook{salt: salt}(IPoolManager(SEPOLIA_POOL_MANAGER));
        vm.stopBroadcast();

        require(address(hook) == expectedAddress, "hook address mismatch");
    }
}
