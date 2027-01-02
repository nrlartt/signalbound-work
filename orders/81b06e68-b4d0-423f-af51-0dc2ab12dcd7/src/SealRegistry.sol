// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SealRegistry {
    struct Seal {
        address attester;
        uint64 timestamp;
        bool active;
    }

    mapping(address => mapping(bytes32 => Seal)) public seals;

    error ZeroHash();
    error AlreadyAttested();
    error NotActive();

    event Attested(address indexed attester, bytes32 indexed docHash, string label, uint64 timestamp);
    event Revoked(address indexed attester, bytes32 indexed docHash, uint64 timestamp);

    function attest(bytes32 docHash, string calldata label) external {
        if (docHash == bytes32(0)) revert ZeroHash();
        Seal storage s = seals[msg.sender][docHash];
        if (s.active) revert AlreadyAttested();
        uint64 ts = uint64(block.timestamp);
        s.attester = msg.sender;
        s.timestamp = ts;
        s.active = true;
        emit Attested(msg.sender, docHash, label, ts);
    }

    function revoke(bytes32 docHash) external {
        if (docHash == bytes32(0)) revert ZeroHash();
        Seal storage s = seals[msg.sender][docHash];
        if (!s.active) revert NotActive();
        uint64 ts = uint64(block.timestamp);
        s.active = false;
        emit Revoked(msg.sender, docHash, ts);
    }

    function verify(address attester, bytes32 docHash) external view returns (bool active, uint64 timestamp) {
        Seal storage s = seals[attester][docHash];
        return (s.active, s.timestamp);
    }
}
