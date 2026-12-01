# EIP-4788: Beacon block root in the EVM

## Observations

OBSERVATION: EIP-4788 is titled "Beacon block root in the EVM" and is a Final Standards Track Core EIP. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: The EIP was created on 2022-02-10. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: The EIP requires EIP-1559. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: The authors are Alex Stokes (@ralexstokes), Ansgar Dietrichs (@adietrichs), Danny Ryan (@djrtwo), Martin Holst Swende (@holiman), and lightclient (@lightclient). (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: FORK_TIMESTAMP is 1710338135. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: HISTORY_BUFFER_LENGTH is 8191. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: SYSTEM_ADDRESS is 0xfffffffffffffffffffffffffffffffffffffffe. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: BEACON_ROOTS_ADDRESS is 0x000F3df6D732807Ef1319fB7B8bB8522d0Beac02. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: The contract exposes two operations, get and set, selected by the caller: if the caller equals SYSTEM_ADDRESS the operation is set, otherwise it is get. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: For get, callers provide a timestamp encoded as 32 bytes in big-endian format; if the input is not exactly 32 bytes the contract reverts, and if the input equals 0 the contract reverts. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: For get, the contract computes timestamp_idx = timestamp % HISTORY_BUFFER_LENGTH, reads the stored timestamp, reverts if it does not match the queried timestamp, and otherwise returns the beacon root stored at timestamp % HISTORY_BUFFER_LENGTH + HISTORY_BUFFER_LENGTH. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: For set, the caller provides the parent beacon block root as calldata; the contract stores header.timestamp % HISTORY_BUFFER_LENGTH as header.timestamp and header.timestamp % HISTORY_BUFFER_LENGTH + HISTORY_BUFFER_LENGTH as calldata[0:32]. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: Beginning at FORK_TIMESTAMP, execution clients must extend the block header with parent_beacon_block_root, a 32-byte field equal to the hash tree root of the parent beacon block; for a genesis block with no parent beacon block root, 32 zero bytes are used as a placeholder. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: Execution clients must ensure the root value in the block header matches the one provided by the consensus client when verifying a block. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: The motivation is that beacon block roots are cryptographic accumulators allowing proofs of arbitrary consensus state, and exposing them inside the EVM enables trust-minimized access to the consensus layer for staking pools, restaking constructions, smart contract bridges, MEV mitigations, and more. (source: https://eips.ethereum.org/EIPS/eip-4788)
OBSERVATION: The same metadata, constants, contract behavior, and motivation text appear in the GitHub mirror of the EIP. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-4788.md)

## Inferences

INFERENCE: A caller reads a root by sending exactly 32 bytes of big-endian timestamp calldata to BEACON_ROOTS_ADDRESS from an address other than SYSTEM_ADDRESS; it receives the stored beacon root back, and the call reverts if the calldata is not 32 bytes, is zero, or does not match the timestamp stored at timestamp % HISTORY_BUFFER_LENGTH. (source: https://eips.ethereum.org/EIPS/eip-4788)
INFERENCE: The ring buffer index for a timestamp is computed as timestamp % HISTORY_BUFFER_LENGTH, i.e. timestamp % 8191, with the root stored at that index plus HISTORY_BUFFER_LENGTH. (source: https://eips.ethereum.org/EIPS/eip-4788)
INFERENCE: The EIP solves the problem of trust-minimized EVM access to consensus-layer state by committing beacon block roots into execution payload headers and storing them in a bounded ring-buffer contract, supporting staking pools, restaking, bridges, and MEV mitigations without trusting external oracles. (source: https://eips.ethereum.org/EIPS/eip-4788)

## Unread sources and limitations

UNKNOWN: No unread sources exist; both permitted sources were fetched successfully. (source: worker fetch result for source 1 and source 2)

## Sources

https://eips.ethereum.org/EIPS/eip-4788
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-4788.md