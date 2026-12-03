// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title NameBoard
 * @dev A first-come name registry with no ETH handling.
 * Names are bytes32 values. Claiming, transferring and renouncing names
 * are tracked with ownership counts and events.
 */
contract NameBoard {
    // Zero name is not allowed.
    error ZeroName();
    // Name is already claimed.
    error Taken();
    // Caller is not the owner of the name.
    error NotOwner();
    // Transfer target is the zero address.
    error ZeroAddress();

    // Emitted when a name is claimed.
    event Claimed(bytes32 indexed name, address indexed owner);
    // Emitted when a name is transferred.
    event Transferred(bytes32 indexed name, address indexed from, address indexed to);
    // Emitted when a name is renounced.
    event Renounced(bytes32 indexed name, address indexed owner);

    // Mapping from name to its current owner (zero when free).
    mapping(bytes32 => address) public owners;
    // Mapping from owner address to number of names currently held.
    mapping(address => uint256) public claimCounts;

    /**
     * @dev Claims an unclaimed name for the caller.
     * @param name The name to claim.
     */
    function claim(bytes32 name) external {
        if (name == bytes32(0)) {
            revert ZeroName();
        }
        if (owners[name] != address(0)) {
            revert Taken();
        }
        owners[name] = msg.sender;
        claimCounts[msg.sender] += 1;
        emit Claimed(name, msg.sender);
    }

    /**
     * @dev Transfers ownership of a name to another address.
     * @param name The name to transfer.
     * @param to The new owner address.
     */
    function transferName(bytes32 name, address to) external {
        if (owners[name] != msg.sender) {
            revert NotOwner();
        }
        if (to == address(0)) {
            revert ZeroAddress();
        }
        owners[name] = to;
        claimCounts[msg.sender] -= 1;
        claimCounts[to] += 1;
        emit Transferred(name, msg.sender, to);
    }

    /**
     * @dev Renounces ownership of a name, freeing it for anyone to claim.
     * @param name The name to renounce.
     */
    function renounce(bytes32 name) external {
        if (owners[name] != msg.sender) {
            revert NotOwner();
        }
        owners[name] = address(0);
        claimCounts[msg.sender] -= 1;
        emit Renounced(name, msg.sender);
    }

    /**
     * @dev Returns the owner of a name, or zero address if free.
     * @param name The name to query.
     * @return The owner address.
     */
    function ownerOf(bytes32 name) external view returns (address) {
        return owners[name];
    }

    /**
     * @dev Returns the number of names an address currently holds.
     * @param owner The address to query.
     * @return The count of names held.
     */
    function claimCount(address owner) external view returns (uint256) {
        return claimCounts[owner];
    }
}