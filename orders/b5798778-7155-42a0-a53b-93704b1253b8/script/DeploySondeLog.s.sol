// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {SondeLog} from "../src/SondeLog.sol";

/// @title DeploySondeLog
/// @notice Foundry deployment entry point for Ethereum Sepolia.
/// @dev Uses Foundry's environment and broadcast cheatcodes without importing test libraries.
contract DeploySondeLog {
    /// @notice The selected chain is not Ethereum Sepolia.
    error WrongChain(uint256 chainId);

    /// @notice Foundry could not read the signer or control the broadcast.
    error ScriptOperationFailed();

    /// @notice The configured deployment signer is the zero address.
    error InvalidSigner();

    address private constant FOUNDRY_HOST = address(uint160(uint256(keccak256("hevm cheat code"))));
    uint256 private constant SEPOLIA_CHAIN_ID = 11155111;

    /// @notice Creates SondeLog using the externally configured Foundry signer.
    /// @return deployed The newly created SondeLog instance.
    function run() external returns (SondeLog deployed) {
        if (block.chainid != SEPOLIA_CHAIN_ID) revert WrongChain(block.chainid);

        bytes memory result = _invoke(
            abi.encodeWithSignature("envAddress(string)", "SONDELOG_SIGNER")
        );
        if (result.length != 32) revert ScriptOperationFailed();
        address signer = abi.decode(result, (address));
        if (signer == address(0)) revert InvalidSigner();

        _invoke(abi.encodeWithSignature("startBroadcast(address)", signer));
        deployed = new SondeLog();
        _invoke(abi.encodeWithSignature("stopBroadcast()"));
    }

    /// @dev Preserves Foundry's diagnostic revert data when available.
    function _invoke(bytes memory input) private returns (bytes memory output) {
        (bool ok, bytes memory data) = FOUNDRY_HOST.call(input);
        if (!ok) {
            if (data.length == 0) revert ScriptOperationFailed();
            assembly ("memory-safe") {
                revert(add(data, 32), mload(data))
            }
        }
        return data;
    }
}
